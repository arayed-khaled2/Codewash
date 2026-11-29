import React, { useState } from 'react';
import { Bug } from 'lucide-react';
import { useTranslation } from '../../i18n/useTranslation';
import { ecrireContactBug, lireContactBug } from '../../services/storage';
import { validerContact } from '../../services/bugReport';

/*
 * Réglage du destinataire des rapports de bug (issue #28), dans les Réglages.
 * Pensé pour un parent ou un enseignant : aucun fichier à modifier, aucune recompilation.
 */
const CHAMP =
    'w-full bg-slate-900 text-white rounded-lg border-2 border-slate-600 p-2 focus:border-yellow-400 outline-none';

const BugReportContactSettings = () => {
    const { t } = useTranslation();
    const [contact, setContact] = useState(lireContactBug);
    const [message, setMessage] = useState(null);

    const changer = (champ) => (e) => {
        const valeur = e.target.value;
        setContact((actuel) => ({ ...actuel, [champ]: valeur }));
        setMessage(null);
    };

    const enregistrer = (e) => {
        e.preventDefault();
        const erreur = validerContact(contact);
        if (erreur) {
            setMessage({ erreur: true, cle: erreur });
            return;
        }
        ecrireContactBug(contact);
        setMessage({ erreur: false, cle: 'settings.bugContactSaved' });
    };

    return (
        <div>
            <h3 className="text-xl text-blue-300 mb-5 font-bold flex items-center gap-3 uppercase tracking-wider">
                <Bug size={20} /> {t('settings.bugContact')}
            </h3>
            <form
                onSubmit={enregistrer}
                noValidate
                className="space-y-3 bg-slate-900/50 p-5 rounded-xl border-2 border-slate-600"
            >
                <p className="text-slate-400 text-sm">{t('settings.bugContactHelp')}</p>
                <label htmlFor="bug-contact-url" className="block text-slate-300 font-bold text-sm">
                    {t('settings.bugContactUrl')}
                </label>
                <input
                    id="bug-contact-url"
                    type="text"
                    inputMode="url"
                    value={contact.url}
                    onChange={changer('url')}
                    placeholder="https://"
                    className={CHAMP}
                />
                <label htmlFor="bug-contact-email" className="block text-slate-300 font-bold text-sm">
                    {t('settings.bugContactEmail')}
                </label>
                <input
                    id="bug-contact-email"
                    type="text"
                    inputMode="email"
                    value={contact.email}
                    onChange={changer('email')}
                    className={CHAMP}
                />
                <button
                    type="submit"
                    className="bg-blue-600 hover:bg-blue-500 text-white py-2 px-6 rounded-lg font-bold uppercase border-2 border-blue-400"
                >
                    {t('settings.bugContactSave')}
                </button>
                {message && (
                    <p
                        role={message.erreur ? 'alert' : 'status'}
                        className={message.erreur ? 'text-red-400 font-bold' : 'text-green-400 font-bold'}
                    >
                        {t(message.cle)}
                    </p>
                )}
            </form>
        </div>
    );
};

export default BugReportContactSettings;
