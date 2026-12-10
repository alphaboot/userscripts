// ==UserScript==
// @name         Holodex Video Topic Filter
// @version      2.2
// @description  Adds a menu to filter videos by topic on Holodex
// @author       alphabetsoup
// @match        https://holodex.net/*
// @exclude      https://holodex.net/multiview*
// @grant        none
// @updateURL    https://raw.githubusercontent.com/alphaboot/userscripts/main/holodex_topic_filter.user.js
// @downloadURL  https://raw.githubusercontent.com/alphaboot/userscripts/main/holodex_topic_filter.user.js
// ==/UserScript==

(function() {
    'use strict';

    const NO_TOPIC = '(no topic)';
    const STORAGE_KEY = 'holodexTopicFilter';
    const CONTAINERS = 'div.container.py-0.container--fluid';
    const CARDS = 'div.video-col.flex-column.col';
    const SECTIONS = ['Live', 'Upcoming'];

    // Saved filters (survive refreshes and browser restarts)
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {}; } catch (e) { /* use defaults */ }
    const hidden = new Set(saved.hidden || []);
    const show = saved.show || [true, true];

    let topics = [[], []];
    let menu = null;

    const font = document.createElement('link');
    font.rel = 'stylesheet';
    font.href = 'https://fonts.googleapis.com/css2?family=Roboto:wght@400;700&display=swap';

    const style = document.createElement('style');
    style.textContent = `
        * { font-family: 'Roboto', sans-serif; }
        [data-htf-hidden] { display: none !important; }
        #htfButton { position: fixed; top: 10px; right: 154px; z-index: 1000; padding: 10px;
            background: #007bff; color: #fff; border: 0; border-radius: 4px; cursor: pointer;
            box-shadow: 0 2px 5px rgba(0,0,0,.2); }
        #htfMenu { position: fixed; top: 50px; right: 3px; z-index: 1000;
            width: max-content; max-width: calc(100vw - 6px); max-height: min(750px, calc(100vh - 60px));
            overflow: auto; scrollbar-gutter: stable; white-space: nowrap; font-size: small;
            background: #fff; color: #000; border: 1px solid #ccc; box-shadow: 0 2px 5px rgba(0,0,0,.2); }
        #htfMenu header { position: sticky; top: 0; background: #fff; padding: 5px 10px 10px;
            border-bottom: 1px solid #ccc; }
        #htfMenu section { padding: 0 10px 5px; }
        #htfMenu h4 { margin: 0 0 10px; }
        #htfMenu h5 { margin: 10px 0 5px; }
        #htfMenu label { display: block; }
        #htfMenu input { margin-right: 4px; }
        #htfMenu button { margin-right: 8px; }
    `;
    document.head.append(font, style);

    const button = document.createElement('button');
    button.id = 'htfButton';
    document.body.appendChild(button);

    function el(tag, text) {
        const node = document.createElement(tag);
        if (text) node.textContent = text;
        return node;
    }

    function topicOf(card) {
        return card.querySelector('div.video-topic')?.textContent.trim() || NO_TOPIC;
    }

    // Only touch the DOM when something actually changes
    function setHidden(node, hide) {
        if (node.hasAttribute('data-htf-hidden') !== hide) node.toggleAttribute('data-htf-hidden', hide);
    }

    function setText(node, text) {
        if (node.textContent !== text) node.textContent = text;
    }

    // Apply the filters and collect topics in one pass
    function refresh() {
        const containers = document.querySelectorAll(CONTAINERS);
        document.querySelectorAll(CARDS).forEach(card => setHidden(card, hidden.has(topicOf(card))));

        const found = SECTIONS.map((_, i) => {
            const container = containers[i];
            if (!container) return [];
            setHidden(container, !show[i]);
            return [...new Set(Array.from(container.querySelectorAll(CARDS), topicOf))]
                .sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }));
        });

        setText(button, hidden.size ? `Topic (${hidden.size})` : 'Topic');

        // Rebuild an open menu only if the topic list changed
        if (JSON.stringify(found) !== JSON.stringify(topics)) {
            topics = found;
            if (menu) renderMenu();
        }
    }

    function update() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify({ hidden: [...hidden], show }));
        } catch (e) { /* filters still work for this visit */ }
        refresh();
        if (menu) renderMenu();
    }

    function checkbox(text, checked, onChange) {
        const label = el('label');
        const input = el('input');
        input.type = 'checkbox';
        input.checked = checked;
        input.addEventListener('change', () => { onChange(input.checked); update(); });
        label.append(input, text);
        return label;
    }

    function action(text, onClick) {
        const btn = el('button', text);
        btn.addEventListener('click', () => { onClick(); update(); });
        return btn;
    }

    function renderMenu() {
        const scroll = menu.scrollTop;
        const header = el('header');
        header.append(
            el('h4', 'Filter by Topic'),
            ...SECTIONS.map((name, i) => checkbox(`Show ${name}`, show[i], on => { show[i] = on; })),
            action('Check All', () => hidden.clear()),
            action('Uncheck All', () => topics.flat().forEach(t => hidden.add(t)))
        );
        menu.replaceChildren(header);

        topics.forEach((list, i) => {
            if (!list.length) return;
            const section = el('section');
            section.append(
                el('h5', `${SECTIONS[i]} Topics`),
                ...list.map(topic => checkbox(topic, !hidden.has(topic), on => {
                    if (on) hidden.delete(topic);
                    else hidden.add(topic);
                }))
            );
            menu.appendChild(section);
        });
        menu.scrollTop = scroll;
    }

    button.addEventListener('click', () => {
        if (menu) {
            menu.remove();
            menu = null;
            return;
        }
        menu = el('div');
        menu.id = 'htfMenu';
        document.body.appendChild(menu);
        refresh();
        renderMenu();
    });

    // Batch bursts of page changes into one refresh every 150ms at most
    let timer = null;
    new MutationObserver(() => {
        timer ??= setTimeout(() => { timer = null; refresh(); }, 150);
    }).observe(document.body, { childList: true, subtree: true, characterData: true });

    refresh();
})();
