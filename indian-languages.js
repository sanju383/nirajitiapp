(function () {
    'use strict';

    // All 22 Recognized Languages of India (Eighth Schedule of the Constitution of India)
    const INDIAN_LANGUAGES = [
        { code: 'hi', name: 'Hindi', native: 'हिन्दी', script: 'Devanagari', isDefault: true, popular: true },
        { code: 'bn', name: 'Bengali', native: 'বাংলা', script: 'Bengali', popular: true },
        { code: 'mr', name: 'Marathi', native: 'मराठी', script: 'Devanagari', popular: true },
        { code: 'te', name: 'Telugu', native: 'తెలుగు', script: 'Telugu', popular: true },
        { code: 'ta', name: 'Tamil', native: 'தமிழ்', script: 'Tamil', popular: true },
        { code: 'gu', name: 'Gujarati', native: 'ગુજરાતી', script: 'Gujarati', popular: true },
        { code: 'ur', name: 'Urdu', native: 'اردو', script: 'Perso-Arabic', rtl: true, popular: true },
        { code: 'kn', name: 'Kannada', native: 'ಕನ್ನಡ', script: 'Kannada', popular: true },
        { code: 'or', name: 'Odia', native: 'ଓଡ଼ିଆ', script: 'Odia', popular: true },
        { code: 'ml', name: 'Malayalam', native: 'മലയാളം', script: 'Malayalam', popular: true },
        { code: 'pa', name: 'Punjabi', native: 'ਪੰਜਾਬੀ', script: 'Gurmukhi', popular: true },
        { code: 'as', name: 'Assamese', native: 'অসমীয়া', script: 'Bengali-Assamese', popular: true },
        { code: 'mai', name: 'Maithili', native: 'मैथिली', script: 'Devanagari' },
        { code: 'sat', name: 'Santali', native: 'ᱥᱟᱱᱛᱟᱲᱤ', script: 'Ol Chiki' },
        { code: 'ks', name: 'Kashmiri', native: 'कॉशुर / کٲشُر', script: 'Perso-Arabic', engine: 'wmcloud', rtl: true },
        { code: 'ne', name: 'Nepali', native: 'नेपाली', script: 'Devanagari' },
        { code: 'gom', name: 'Konkani', native: 'कोंकणी', script: 'Devanagari' },
        { code: 'sd', name: 'Sindhi', native: 'सिन्धी / سنڌي', script: 'Perso-Arabic', rtl: true },
        { code: 'doi', name: 'Dogri', native: 'डोगरी', script: 'Devanagari' },
        { code: 'mni-Mtei', name: 'Manipuri (Meitei)', native: 'মৈতৈলোন্', script: 'Meitei Mayek' },
        { code: 'brx', name: 'Bodo', native: 'बड़ो', script: 'Devanagari', engine: 'wmcloud' },
        { code: 'sa', name: 'Sanskrit', native: 'संस्कृतम्', script: 'Devanagari' }
    ];

    const LANG_STORAGE_KEY = 'niraj_iti_selected_lang_v1';
    const CACHE_PREFIX = 'niraj_iti_tr_v1_';
    const MAX_STORAGE_ENTRIES = 600;
    const memCache = {};
    const inFlight = {};

    function getLanguageInfo(code) {
        return INDIAN_LANGUAGES.find(l => l.code === code) || INDIAN_LANGUAGES[0];
    }

    function isValidLanguage(code) {
        return INDIAN_LANGUAGES.some(l => l.code === code);
    }

    function getSavedLanguage() {
        try {
            const saved = localStorage.getItem(LANG_STORAGE_KEY);
            if (saved && isValidLanguage(saved)) return saved;
        } catch (e) {}
        return 'hi';
    }

    function saveLanguage(code) {
        if (!isValidLanguage(code)) return;
        try {
            localStorage.setItem(LANG_STORAGE_KEY, code);
        } catch (e) {}
    }

    function containsHindi(text) {
        return /[\u0900-\u097F]/.test(String(text || ''));
    }

    function splitBilingual(text) {
        const raw = String(text ?? '');
        const parts = raw.split('|');
        if (parts.length >= 2) {
            return {
                eng: parts[0].trim(),
                hin: parts.slice(1).join('|').trim()
            };
        }
        return {
            eng: raw.trim(),
            hin: ''
        };
    }

    function loadLangCache(langCode) {
        if (memCache[langCode]) return memCache[langCode];
        let parsed = {};
        try {
            const raw = localStorage.getItem(CACHE_PREFIX + langCode);
            if (raw) {
                const obj = JSON.parse(raw);
                if (obj && typeof obj === 'object') parsed = obj;
            }
        } catch (e) {
            parsed = {};
        }
        memCache[langCode] = parsed;
        return parsed;
    }

    function persistLangCache(langCode) {
        try {
            const cache = memCache[langCode];
            if (!cache) return;
            const keys = Object.keys(cache);
            let toSave = cache;
            if (keys.length > MAX_STORAGE_ENTRIES) {
                toSave = {};
                keys.slice(keys.length - MAX_STORAGE_ENTRIES).forEach(k => {
                    toSave[k] = cache[k];
                });
            }
            localStorage.setItem(CACHE_PREFIX + langCode, JSON.stringify(toSave));
        } catch (e) {}
    }

    function getTranslated(langCode, hindiText) {
        const text = String(hindiText ?? '');
        if (!text || langCode === 'hi' || !containsHindi(text)) return text;
        const cache = loadLangCache(langCode);
        return cache[text] !== undefined ? cache[text] : text;
    }

    function escapeHtmlBasic(str) {
        return String(str ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;');
    }

    function decodeHtmlEntities(str) {
        const ta = document.createElement('textarea');
        ta.innerHTML = String(str ?? '');
        return ta.value;
    }

    async function gtxTranslateSingle(text, langCode) {
        const url = 'https://translate.googleapis.com/translate_a/single?client=gtx&sl=hi&tl=' +
            encodeURIComponent(langCode) + '&dt=t&q=' + encodeURIComponent(text);
        const res = await fetch(url);
        if (!res.ok) throw new Error('GTX HTTP ' + res.status);
        const data = await res.json();
        if (data && Array.isArray(data[0])) {
            return data[0].map(seg => (seg && seg[0]) ? seg[0] : '').join('').trim();
        }
        return text;
    }

    async function gtxTranslateBatch(items, langCode) {
        if (items.length === 1) {
            return [await gtxTranslateSingle(items[0], langCode)];
        }
        const sep = '\n###\n';
        const joined = items.join(sep);
        const url = 'https://translate.googleapis.com/translate_a/single?client=gtx&sl=hi&tl=' +
            encodeURIComponent(langCode) + '&dt=t&q=' + encodeURIComponent(joined);
        if (url.length > 1900) {
            const mid = Math.ceil(items.length / 2);
            const [left, right] = await Promise.all([
                gtxTranslateBatch(items.slice(0, mid), langCode),
                gtxTranslateBatch(items.slice(mid), langCode)
            ]);
            return left.concat(right);
        }
        const res = await fetch(url);
        if (!res.ok) throw new Error('GTX Batch HTTP ' + res.status);
        const data = await res.json();
        const combined = (data && Array.isArray(data[0]))
            ? data[0].map(seg => (seg && seg[0]) ? seg[0] : '').join('')
            : '';
        const parts = combined.split(/\n?\s*#{2,4}\s*\n?/).map(s => s.trim());
        if (parts.length === items.length && parts.every(p => p.length > 0)) {
            return parts;
        }
        // Fallback: individual calls with small concurrency
        const out = new Array(items.length);
        const concurrency = 4;
        let idx = 0;
        async function worker() {
            while (idx < items.length) {
                const i = idx++;
                try {
                    out[i] = await gtxTranslateSingle(items[i], langCode);
                } catch (e) {
                    out[i] = items[i];
                }
            }
        }
        await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, worker));
        return out;
    }

    function getWmcloudTarget(langCode) {
        if (langCode === 'gom') return 'gom';
        if (langCode === 'mni-Mtei') return 'mni';
        return langCode;
    }

    async function wmcloudTranslateBatch(items, langCode) {
        const tgt = getWmcloudTarget(langCode);
        const html = items.map(s => `<p>${escapeHtmlBasic(s)}</p>`).join('');
        const res = await fetch(`https://translate.wmcloud.org/api/translate/hi/${encodeURIComponent(tgt)}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ html })
        });
        if (!res.ok) throw new Error('WMCloud HTTP ' + res.status);
        const data = await res.json();
        const rawHtml = String(data && data.translation ? data.translation : '');
        const matches = [];
        const re = /<p[^>]*>([\s\S]*?)<\/p>/gi;
        let m;
        while ((m = re.exec(rawHtml)) !== null) {
            matches.push(decodeHtmlEntities(m[1].replace(/<[^>]+>/g, '').trim()));
        }
        if (matches.length === items.length) {
            return matches;
        }
        if (items.length === 1) {
            return [decodeHtmlEntities(rawHtml.replace(/<[^>]+>/g, '').trim()) || items[0]];
        }
        const mid = Math.ceil(items.length / 2);
        const [left, right] = await Promise.all([
            wmcloudTranslateBatch(items.slice(0, mid), langCode),
            wmcloudTranslateBatch(items.slice(mid), langCode)
        ]);
        return left.concat(right);
    }

    async function translateChunk(items, langCode) {
        const info = getLanguageInfo(langCode);
        if (info.engine === 'wmcloud') {
            return wmcloudTranslateBatch(items, langCode);
        }
        try {
            return await gtxTranslateBatch(items, langCode);
        } catch (err) {
            try {
                return await wmcloudTranslateBatch(items, langCode);
            } catch (err2) {
                return items.slice();
            }
        }
    }

    async function translateTexts(texts, langCode) {
        if (!langCode || langCode === 'hi') return;
        const cache = loadLangCache(langCode);
        const neededSet = new Set();
        for (const t of texts) {
            const s = String(t ?? '').trim();
            if (s && containsHindi(s) && cache[s] === undefined) {
                neededSet.add(s);
            }
        }
        const needed = Array.from(neededSet);
        if (needed.length === 0) return;

        // Deduplicate against active in-flight calls
        const pendingPromises = [];
        const toFetch = [];
        for (const s of needed) {
            const key = langCode + '||' + s;
            if (inFlight[key]) {
                pendingPromises.push(inFlight[key]);
            } else {
                toFetch.push(s);
            }
        }

        if (toFetch.length > 0) {
            const batchSize = 12;
            const batches = [];
            for (let i = 0; i < toFetch.length; i += batchSize) {
                batches.push(toFetch.slice(i, i + batchSize));
            }
            const jobPromise = (async () => {
                // Run up to 3 batches concurrently for fast UX
                let bIdx = 0;
                async function runner() {
                    while (bIdx < batches.length) {
                        const batch = batches[bIdx++];
                        const translated = await translateChunk(batch, langCode);
                        for (let i = 0; i < batch.length; i++) {
                            const val = translated[i];
                            if (val && val.trim()) {
                                cache[batch[i]] = val.trim();
                            }
                        }
                    }
                }
                await Promise.all(Array.from({ length: Math.min(3, batches.length) }, runner));
                persistLangCache(langCode);
            })();

            for (const s of toFetch) {
                const key = langCode + '||' + s;
                inFlight[key] = jobPromise.finally(() => {
                    delete inFlight[key];
                });
            }
            pendingPromises.push(jobPromise);
        }

        await Promise.all(pendingPromises);
    }

    function collectHindiFromQuestions(questions) {
        const list = [];
        if (!Array.isArray(questions)) return list;
        for (const item of questions) {
            if (!item) continue;
            const qParts = splitBilingual(item.q);
            if (qParts.hin && containsHindi(qParts.hin)) {
                list.push(qParts.hin);
            }
            if (Array.isArray(item.o)) {
                for (const opt of item.o) {
                    const oParts = splitBilingual(opt);
                    if (oParts.hin && containsHindi(oParts.hin)) {
                        list.push(oParts.hin);
                    }
                }
            }
        }
        return list;
    }

    const COMMON_UI_HINDI = [
        'उत्तर',
        'सही',
        'गलत',
        'सभी उत्तर देखें',
        'उत्तर छुपाएं',
        'केवल हिंदी भाषा आपकी चुनी हुई भाषा में बदलेगी',
        'केवल हिंदी भाषा चुनी हुई भाषा में बदलेगी'
    ];

    async function translateQuestions(questions, langCode) {
        if (!langCode || langCode === 'hi') return;
        const texts = collectHindiFromQuestions(questions).concat(COMMON_UI_HINDI);
        await translateTexts(texts, langCode);
    }

    async function translateMarkedUi(langCode) {
        const els = Array.from(document.querySelectorAll('[data-hi-ui]'));
        const phEls = Array.from(document.querySelectorAll('[data-hi-placeholder]'));
        if (langCode === 'hi') {
            els.forEach(el => {
                el.textContent = el.getAttribute('data-hi-ui');
                el.removeAttribute('dir');
            });
            phEls.forEach(el => {
                el.setAttribute('placeholder', el.getAttribute('data-hi-placeholder'));
            });
            return;
        }
        const texts = els.map(el => el.getAttribute('data-hi-ui'))
            .concat(phEls.map(el => el.getAttribute('data-hi-placeholder')))
            .concat(COMMON_UI_HINDI);
        await translateTexts(texts, langCode);
        els.forEach(el => {
            const orig = el.getAttribute('data-hi-ui');
            const tr = getTranslated(langCode, orig);
            el.textContent = tr;
            el.setAttribute('dir', 'auto');
        });
        phEls.forEach(el => {
            const orig = el.getAttribute('data-hi-placeholder');
            el.setAttribute('placeholder', getTranslated(langCode, orig));
        });
    }

    window.INDIAN_LANGUAGES = INDIAN_LANGUAGES;
    window.NirajLangEngine = {
        languages: INDIAN_LANGUAGES,
        getLanguageInfo,
        isValidLanguage,
        getSavedLanguage,
        saveLanguage,
        containsHindi,
        splitBilingual,
        getTranslated,
        translateTexts,
        translateQuestions,
        translateMarkedUi
    };
})();
