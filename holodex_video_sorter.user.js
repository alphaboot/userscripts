// ==UserScript==
// @name         Holodex Video Sorter
// @version      2.3
// @description  Sort videos on Holodex by viewers or duration (without refresh)
// @author       alphabetsoup
// @match        https://holodex.net/*
// @exclude      https://holodex.net/multiview*
// @grant        none
// @updateURL    https://raw.githubusercontent.com/alphaboot/userscripts/main/holodex_video_sorter.user.js
// @downloadURL  https://raw.githubusercontent.com/alphaboot/userscripts/main/holodex_video_sorter.user.js
// ==/UserScript==

(function() {
    'use strict';

    // "• 1.2K Watching" -> 1200 (0 if there's no number)
    function parseViewers(text) {
        const match = text.replace(/,/g, '').match(/(\d+(?:\.\d+)?)\s*([KM])?/);
        if (!match) return 0;
        return Number(match[1]) * ({ K: 1e3, M: 1e6 }[match[2]] || 1);
    }

    // "1:02:03" -> 3723 (0 if blank or not a time)
    function parseDuration(text) {
        return text.trim().split(':').reduce((total, part) => total * 60 + Number(part), 0) || 0;
    }

    const SORTS = {
        Viewers: { selector: '.live-viewers', parse: parseViewers },
        Duration: { selector: '.video-duration-live', parse: parseDuration }
    };

    let mode = 'Duration';

    function sortVideos() {
        const row = document.querySelector('.row.video-row');
        if (!row) return;

        const { selector, parse } = SORTS[mode];
        const direction = reverse.checked ? -1 : 1;

        // Read each card once, sort, then move them all in a single DOM operation
        const sorted = Array.from(row.querySelectorAll('.video-col'), card => ({
            card,
            value: parse(card.querySelector(selector)?.textContent || '')
        })).sort((a, b) => direction * (b.value - a.value));

        row.append(...sorted.map(item => item.card));
    }

    const controls = document.createElement('div');
    controls.style.cssText = 'position:fixed; top:10px; right:335px; z-index:1000; padding:10px;' +
        'border-radius:5px; background:rgba(0,0,0,.7); color:#fff';

    const button = document.createElement('button');
    button.textContent = mode;
    button.style.cssText = 'margin-right:10px; cursor:pointer';

    const reverse = document.createElement('input');
    reverse.type = 'checkbox';

    const label = document.createElement('label');
    label.append(reverse, ' Reverse');

    controls.append(button, label);
    document.body.appendChild(controls);

    button.addEventListener('click', () => {
        mode = mode === 'Viewers' ? 'Duration' : 'Viewers';
        button.textContent = mode;
        sortVideos();
    });

    reverse.addEventListener('change', sortVideos);
})();
