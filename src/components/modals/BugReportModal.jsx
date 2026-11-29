import React, { useState } from 'react';
import { X, ImagePlus, Trash2 } from 'lucide-react';
import { useTranslation } from '../../i18n/useTranslation';
import {
    collecterContexte,
    construireRapport,
    contactEffectif,
    envoyerRapport,
    MAX_CAPTURES,
    moyenEnvoi,
    validerFormulaire,
} from '../../services/bugReport';
import { lireErreurs } from '../../services/errorLog';

/*
 * Fenêtre de signalement de bugs (issue #28)
 * La logique (construction et envoi du rapport) est dans services/bugReport.js.
 * `envoyer` et `lireContact` peuvent être remplacés dans les tests.
 */

const FORMULAIRE_VIDE = {
    description: '',
    etapes: '',
    auteur: '',
    inclureSauvegarde: true,
    inclureErreurs: true,
};

const CHAMP =
    'w-full bg-black/40 text-white rounded-lg border-2 border-stone-600 p-2 focus:border-yellow-400 outline-none';
const ETIQUETTE = 'block text-stone-300 font-bold mb-1';

// Où le rapport va partir, en clair pour le joueur
const libelleCible = (t, contact) => {
    const moyen = moyenEnvoi(contact);
    if (moyen === 'webhook') return t('bugReport.targetWebhook');
    if (moyen === 'email') return t('bugReport.targetEmail', { email: contact.email });
    return t('bugReport.targetFile');
};

const ChoixCaptures = ({ captures, setCaptures, t }) => {
    const ajouter = (e) => {
        const nouvelles = Array.from(e.target.files);
        setCaptures((actuelles) => [...actuelles, ...nouvelles].slice(0, MAX_CAPTURES));
        e.target.value = '';
    };
    const retirer = (index) => setCaptures((actuelles) => actuelles.filter((_, i) => i !== index));

    return (
        <div>
            <span className={ETIQUETTE}>{t('bugReport.screenshots', { max: MAX_CAPTURES })}</span>
            <label className="inline-flex items-center gap-2 cursor-pointer bg-stone-700 hover:bg-stone-600 text-white px-3 py-2 rounded-lg border-2 border-stone-500">
                <ImagePlus size={18} />
                {t('bugReport.addScreenshots')}
                <input type="file" accept="image/*" multiple onChange={ajouter} className="sr-only" />
            </label>
            <ul className="mt-2 flex flex-col gap-1">
                {captures.map((fichier, index) => (
                    <li
                        key={`${fichier.name}-${index}`}
                        className="flex items-center justify-between bg-black/30 rounded px-2 py-1"
                    >
                        <span className="text-stone-300 text-sm truncate">{fichier.name}</span>
                        <button
                            type="button"
                            onClick={() => retirer(index)}
                            aria-label={t('bugReport.removeScreenshot', { name: fichier.name })}
                            className="text-red-400 hover:text-red-300"
                        >
                            <Trash2 size={16} />
                        </button>
                    </li>
                ))}
            </ul>
        </div>
    );
};

const CaseACocher = ({ id, checked, onChange, children }) => (
    <label htmlFor={id} className="flex items-center gap-2 text-stone-300 cursor-pointer">
        <input id={id} type="checkbox" checked={checked} onChange={onChange} className="w-4 h-4 accent-yellow-400" />
        {children}
    </label>
);

const Formulaire = ({ formulaire, changer, captures, setCaptures, etat, contact, onSubmit, onTelecharger, t }) => {
    const enCours = etat.statut === 'envoi';
    return (
        <form onSubmit={onSubmit} className="flex flex-col gap-4 text-left" noValidate>
            <p className="text-stone-400">{t('bugReport.intro')}</p>
            <div>
                <label htmlFor="bug-description" className={ETIQUETTE}>
                    {t('bugReport.description')}
                </label>
                <textarea
                    id="bug-description"
                    rows={3}
                    value={formulaire.description}
                    onChange={changer('description')}
                    placeholder={t('bugReport.descriptionPlaceholder')}
                    className={CHAMP}
                />
            </div>
            <div>
                <label htmlFor="bug-etapes" className={ETIQUETTE}>
                    {t('bugReport.steps')}
                </label>
                <textarea
                    id="bug-etapes"
                    rows={3}
                    value={formulaire.etapes}
                    onChange={changer('etapes')}
                    placeholder={t('bugReport.stepsPlaceholder')}
                    className={CHAMP}
                />
            </div>
            <div>
                <label htmlFor="bug-auteur" className={ETIQUETTE}>
                    {t('bugReport.reporter')}
                </label>
                <input
                    id="bug-auteur"
                    type="text"
                    value={formulaire.auteur}
                    onChange={changer('auteur')}
                    className={CHAMP}
                />
            </div>
            <ChoixCaptures captures={captures} setCaptures={setCaptures} t={t} />
            <CaseACocher
                id="bug-sauvegarde"
                checked={formulaire.inclureSauvegarde}
                onChange={changer('inclureSauvegarde')}
            >
                {t('bugReport.includeSave')}
            </CaseACocher>
            <CaseACocher id="bug-erreurs" checked={formulaire.inclureErreurs} onChange={changer('inclureErreurs')}>
                {t('bugReport.includeLogs', { count: lireErreurs().length })}
            </CaseACocher>
            <p className="text-sm text-stone-500">{t('bugReport.sendTo', { target: libelleCible(t, contact) })}</p>
            {etat.erreur && (
                <p role="alert" className="text-red-400 font-bold">
                    {t(etat.erreur)}
                </p>
            )}
            <div className="flex flex-wrap gap-3">
                <button
                    type="submit"
                    disabled={enCours}
                    className="flex-1 bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white py-3 px-6 rounded-lg font-bold uppercase tracking-wider border-2 border-red-400"
                >
                    {enCours ? t('bugReport.sending') : t('bugReport.send')}
                </button>
                {etat.statut === 'erreur' && (
                    <button
                        type="button"
                        onClick={onTelecharger}
                        className="flex-1 bg-stone-700 hover:bg-stone-600 text-white py-3 px-6 rounded-lg font-bold border-2 border-stone-500"
                    >
                        {t('bugReport.downloadInstead')}
                    </button>
                )}
            </div>
        </form>
    );
};

const Resultat = ({ etat, onClose, t }) => (
    <div className="flex flex-col items-center gap-6 text-center">
        <p role="status" className="text-green-400 text-xl font-bold">
            {t(`bugReport.success.${etat.moyen}`, { file: etat.fichier })}
        </p>
        <button
            type="button"
            onClick={onClose}
            className="bg-stone-700 hover:bg-stone-600 text-white py-3 px-8 rounded-lg font-bold uppercase border-2 border-stone-500"
        >
            {t('bugReport.close')}
        </button>
    </div>
);

const BugReportModal = ({ isOpen, onClose, profil, envoyer = envoyerRapport, lireContact = contactEffectif }) => {
    const { t, language } = useTranslation();
    const [formulaire, setFormulaire] = useState(FORMULAIRE_VIDE);
    const [captures, setCaptures] = useState([]);
    const [etat, setEtat] = useState({ statut: 'saisie' });

    if (!isOpen) return null;

    const contact = lireContact();

    const fermer = () => {
        setFormulaire(FORMULAIRE_VIDE);
        setCaptures([]);
        setEtat({ statut: 'saisie' });
        onClose();
    };

    const changer = (champ) => (e) => {
        const { type, checked, value } = e.target;
        setFormulaire((actuel) => ({ ...actuel, [champ]: type === 'checkbox' ? checked : value }));
    };

    const rapportActuel = () => construireRapport(formulaire, collecterContexte({ langue: language, profil }));

    const terminer = (resultat) =>
        setEtat(resultat.ok ? { statut: 'fini', ...resultat } : { statut: 'erreur', erreur: resultat.erreur });

    const soumettre = async (e) => {
        e.preventDefault();
        const erreur = validerFormulaire(formulaire);
        if (erreur) {
            setEtat({ statut: 'saisie', erreur });
            return;
        }
        setEtat({ statut: 'envoi' });
        terminer(await envoyer(rapportActuel(), captures, contact));
    };

    // Si le serveur ne répond pas, on peut toujours garder le rapport dans un fichier
    const telechargerALaPlace = async () => {
        terminer(await envoyer(rapportActuel(), captures, { url: '', email: '' }));
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={fermer}></div>
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="bug-report-titre"
                className="relative bg-stone-900 border-4 border-stone-600 rounded-2xl p-8 w-full max-w-2xl mx-4 shadow-2xl max-h-[90vh] overflow-y-auto"
            >
                <button
                    type="button"
                    onClick={fermer}
                    aria-label={t('bugReport.close')}
                    className="absolute top-4 right-4 text-gray-400 hover:text-white"
                >
                    <X size={24} />
                </button>
                <h2
                    id="bug-report-titre"
                    className="text-3xl font-bold text-slate-300 uppercase tracking-wider mb-4 text-center"
                >
                    {t('bugReport.title')}
                </h2>
                {etat.statut === 'fini' ? (
                    <Resultat etat={etat} onClose={fermer} t={t} />
                ) : (
                    <Formulaire
                        formulaire={formulaire}
                        changer={changer}
                        captures={captures}
                        setCaptures={setCaptures}
                        etat={etat}
                        contact={contact}
                        onSubmit={soumettre}
                        onTelecharger={telechargerALaPlace}
                        t={t}
                    />
                )}
            </div>
        </div>
    );
};

export default BugReportModal;
