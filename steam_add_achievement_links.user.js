// ==UserScript==
// @name         [Steam] Add Achievement Links
// @version      2.0
// @description  Adds achievement links to Steam store reviews, community hubs and user content
// @author       alphabetsoup
// @match        https://store.steampowered.com/app/*
// @match        https://steamcommunity.com/app/*
// @match        https://steamcommunity.com/sharedfiles/filedetails/?id=*
// @grant        GM_addStyle
// @run-at       document-idle
// @updateURL    https://raw.githubusercontent.com/alphaboot/userscripts/main/steam_add_achievement_links.user.js
// @downloadURL  https://raw.githubusercontent.com/alphaboot/userscripts/main/steam_add_achievement_links.user.js
// ==/UserScript==
 
(function () {
    'use strict';
 
    const LINK_TEXT = 'View Achievements';
    const PROFILE_SELECTOR =
        'a[href*="steamcommunity.com/id/"], a[href*="steamcommunity.com/profiles/"]';
 
    /* ========== Shared helpers ========== */
 
    // Builds a user's achievements URL, with or without a trailing slash on the profile URL
    function achievementsURL(profileURL, appid) {
        return `${profileURL.replace(/\/?$/, '/')}stats/${appid}/achievements/`;
    }
 
    function createLink(profileURL, appid, className, text = LINK_TEXT) {
        const link = document.createElement('a');
        link.href = achievementsURL(profileURL, appid);
        link.className = className;
        link.textContent = text;
        link.target = '_blank';
        return link;
    }
 
    // Runs a function now, and again whenever elements are added to the page
    function runOnPageChanges(callback) {
        callback();
        new MutationObserver(callback).observe(document.body, { childList: true, subtree: true });
    }
 
    /* ========== Store page: reviews ========== */
 
    function addToReviews(appid) {
        // Each review header contains a "/recommended" link ("X reviews")
        document.querySelectorAll('a[href*="/recommended"]').forEach(recLink => {
            const header = recLink.closest('div[class*="Panel"]')?.parentElement?.parentElement;
            if (!header || header.querySelector('.num_achievements')) return;
 
            const profileLink = header.querySelector('a[data-miniprofile]');
            if (!profileLink) return;
 
            const link = createLink(profileLink.href, appid, 'num_achievements');
            recLink.parentElement.appendChild(link);
        });
    }
 
    /* ========== Community hub: discussion popup menus ========== */
 
    function addToPopupMenus(appid) {
        document.querySelectorAll('.popup_body.popup_menu').forEach(menu => {
            if (menu.querySelector('.achievements_link')) return;
 
            const profileLink = menu.querySelector(PROFILE_SELECTOR);
            if (!profileLink) return;
 
            const link = createLink(profileLink.href, appid, 'popup_menu_item tight achievements_link');
            link.removeAttribute('target'); // menu items open in the same tab
            menu.appendChild(link);
        });
    }
 
    /* ========== Community hub: media cards ========== */
 
    function addToMediaCards(appid) {
        document.querySelectorAll('.apphub_friend_block').forEach(block => {
            if (!block.querySelector('.apphub_achievements_link')) {
                const profileLink = block.querySelector(PROFILE_SELECTOR);
                if (profileLink) {
                    const wrapper = document.createElement('div');
                    wrapper.className = 'apphub_CardContentMoreLink apphub_achievements_link';
                    wrapper.appendChild(createLink(profileLink.href, appid, ''));
                    block.appendChild(wrapper);
                }
            }
 
            // Mark the last link in the card so its spacing can be removed
            const links = block.querySelectorAll('.apphub_CardContentMoreLink');
            if (links.length > 1) {
                links.forEach((link, i) =>
                    link.classList.toggle('last-child-conditional', i === links.length - 1));
            }
        });
    }
 
    /* ========== User content page: creators sidebar ========== */
 
    function addToCreators() {
        // This page's URL has no appid, so read it from the store link
        const appid = document.querySelector('a[data-appid]')?.dataset.appid;
        if (!appid) return;
 
        document.querySelectorAll('.creatorsBlock .friendBlock').forEach(creator => {
            const profileLink = creator.querySelector('a.friendBlockLinkOverlay');
            if (!profileLink) return;
 
            creator.style.position = 'relative'; // anchors the trophy to this block
            creator.appendChild(createLink(profileLink.href, appid, 'viewAchievementsLink', '🏆'));
        });
    }
 
    /* ========== Styles ========== */
 
    GM_addStyle(`
        /* Store reviews */
        .num_achievements {
            color: #c6dbf4;
            font-size: 11px;
            line-height: 17px;
        }
 
        /* Media cards */
        .apphub_friend_block .apphub_CardContentMoreLink {
            display: inline-flex;
            align-items: center;
            justify-content: flex-start;
            margin-right: 10px;
            vertical-align: top;
        }
 
        .apphub_friend_block .apphub_CardContentMoreLink.last-child-conditional {
            padding-left: 0;
            margin-right: 0;
        }
 
        .apphub_friend_block_container {
            max-width: 100%;
        }
 
        /* Creators sidebar */
        .viewAchievementsLink {
            position: absolute;
            right: 3px;
            bottom: 3px;
            z-index: 20; /* above the profile overlay */
            padding: 4px;
            border-radius: 3px;
            background: rgba(0, 0, 0, 0.5);
            color: #66c0f4;
            font-family: 'Motiva Sans', Arial, sans-serif;
            font-size: 14px;
            text-decoration: none;
            pointer-events: auto;
        }
    `);
 
    /* ========== Start: pick what to run for this page ========== */
 
    const { hostname, pathname } = window.location;
 
    if (pathname.startsWith('/sharedfiles/')) {
        addToCreators();
        return;
    }
 
    const appid = pathname.match(/\/app\/(\d+)/)?.[1];
    if (!appid) return;
 
    if (hostname === 'store.steampowered.com') {
        runOnPageChanges(() => addToReviews(appid));
    } else {
        runOnPageChanges(() => {
            addToPopupMenus(appid);
            addToMediaCards(appid);
        });
    }
})();
 
