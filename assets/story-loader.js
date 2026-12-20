/**
 * story-loader.js — Que Story Engine Bridge
 *
 * Reads ?story=ISSUE_ID from the URL and injects the matching story
 * content from data/stories.json into the current page.
 *
 * Data source: /que_story/data/stories.json
 * Built each week by que_engine from the discord export JSONs.
 * Keys are full issue IDs: "2026-05-03_alignment_capricorn_674"
 *
 * Required page elements: .episode-body, .eyebrow, .hero, .btns
 */

(function () {
  const STORIES_URL =
    "https://moodque.github.io/que_story/data/stories.json";

  // The site root, from this script's own address (assets/story-loader.js), so the same file
  // works on story.html (root) and story/<name>.html (one folder down).
  const SITE_ROOT = document.currentScript && document.currentScript.src
    ? new URL("..", document.currentScript.src).href : "";

  const params  = new URLSearchParams(window.location.search);
  const storyId = params.get("story");

  // No param: a story/<id>.html page shows this month's scene story for its territory.
  if (!storyId) {
    const seed = document.body.dataset.territory;
    if (seed) sceneStoryFor({ territory: seed, territory_id: seed }).then(function (scene) {
      const bodyEl = document.querySelector(".episode-body");
      if (!scene || !bodyEl) return;
      showScene(bodyEl, scene);
      const h1 = document.querySelector("h1"), ew = document.querySelector(".eyebrow");
      if (h1) h1.textContent = scene.title;
      if (ew) ew.textContent = scene.territory + ", " + scene.realm;
      const label = document.querySelector(".episode-label");
      if (label) label.textContent = "Where the signal carried Que";
      setHero(SITE_ROOT + scene.image);
    });
    return;
  }

  async function load() {
    try {
      const res = await fetch(STORIES_URL);
      if (!res.ok) throw new Error("stories.json fetch failed: " + res.status);
      const stories = await res.json();

      const story = stories[storyId];

      if (!story) {
        appendSignalNote("Signal not found — showing seed content.");
        return;
      }

      // Inject story body.
      //
      // Prefer the weekly mythology story (`story`: an array of paragraphs, the last one
      // an engagement question), attached by stories_publisher from 2026-09-14. Without one,
      // show this month's scene story for the territory ("where the signal carried Que",
      // data/scene_stories.json, 2026-12-20). `blurb`, the old Discord teaser template, is
      // only the last resort.
      const bodyEl = document.querySelector(".episode-body");
      const hasWeekly = Array.isArray(story.story) && story.story.length;
      const scene = hasWeekly ? null : await sceneStoryFor(story);
      if (bodyEl && Array.isArray(story.story) && story.story.length) {
        bodyEl.textContent = "";
        story.story.forEach(function (para, i) {
          const p = document.createElement("p");
          p.textContent = para;
          // The closing question is the ask; let it read as one.
          if (i === story.story.length - 1 && story.story.length > 1) {
            p.className = "episode-question";
          }
          bodyEl.appendChild(p);
        });
        if (story.story_title) {
          const label = document.querySelector(".episode-label");
          if (label) label.textContent = story.story_title;
        }
        if (story.story_week) {
          const meta = document.createElement("p");
          meta.className = "episode-meta";
          meta.textContent = "The week of " + story.story_week.replace(" to ", " → ");
          bodyEl.appendChild(meta);
        }
      } else if (bodyEl && scene) {
        showScene(bodyEl, scene);
        const label = document.querySelector(".episode-label");
        if (label) label.textContent = scene.title;
      } else if (bodyEl && story.blurb) {
        bodyEl.textContent = story.blurb;
      }

      // Override page title with story title
      if (story.title) {
        const h1 = document.querySelector("h1");
        if (h1) h1.textContent = story.title;
        document.title = story.title + " | moodQue";
      }

      // The chapter's illustration: the APPROVED scene for its territory (Cyan City brief step 6/7).
      // que_engine's publish step copies only review-gate-approved territory images into
      // assets/field_backgrounds/, so the page always shows the same scene the stream and
      // Shorts use. Any problem keeps the page's default image.
      if (scene) setHero(SITE_ROOT + scene.image);
      else setChapterScene(story);

      // Update eyebrow with territory + emoji
      if (story.territory) {
        const ew = document.querySelector(".eyebrow");
        if (ew) {
          ew.textContent = (scene ? scene.territory : story.territory) + (story.emoji_hint ? "  " + story.emoji_hint : "");
        }
      }

      appendSignalNote("Signal confirmed · " + storyId.replace(/_/g, " "));

    } catch (err) {
      // Fail silently — static seed content remains visible
      console.warn("[story-loader] Could not load story signal:", err);
    }
  }

  // Write a scene story into the page, its "what this territory is" line last.
  function showScene(bodyEl, scene) {
    bodyEl.textContent = "";
    scene.story.concat([scene.territory_line]).forEach(function (para, i) {
      const p = document.createElement("p");
      p.textContent = para;
      if (i === scene.story.length) p.className = "episode-question";
      bodyEl.appendChild(p);
    });
  }

  // This month's scene story for a territory, or null. Older entries use the hunt's short id
  // ("echo"), newer ones the territory name ("The Hollow"), so both are matched.
  async function sceneStoryFor(story) {
    try {
      const res = await fetch(SITE_ROOT + "data/scene_stories.json", { cache: "no-cache" });
      if (!res.ok) return null;
      const data = await res.json();
      return (data.months[data.latest] || []).find(function (s) {
        return s.mis_slug === slugFor(story.territory) || s.public_id === story.territory_id;
      }) || null;
    } catch (err) {
      return null;
    }
  }

  // Turns "The Weight" into "the_weight" (the field_backgrounds key).
  function slugFor(name) {
    return String(name || "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
  }

  // Sets the hero to the approved background for the story's territory.
  // field_backgrounds/index.json maps both MIS slugs ("the_weight") and the older public
  // ids ("terra") to a file; its generated_at busts the browser cache after a new publish.
  async function setChapterScene(story) {
    try {
      const hero = document.querySelector(".hero");
      if (!hero) return;
      const base = SITE_ROOT + "assets/field_backgrounds/";
      const res = await fetch(base + "index.json", { cache: "no-cache" });
      if (!res.ok) return;
      const index = await res.json();
      const files = index.backgrounds || {};
      const file = files[slugFor(story.territory)] || files[story.territory_id];
      if (!file) return;
      setHero(base + file + "?v=" + encodeURIComponent(index.generated_at || ""));
    } catch (err) {
      console.warn("[story-loader] chapter scene unavailable:", err);
    }
  }

  // Swap the hero only once the image really loads, so a 404 leaves the page's default art alone.
  function setHero(url) {
    const hero = document.querySelector(".hero");
    if (!hero) return;
    const probe = new Image();
    probe.onload = function () {
      hero.style.backgroundImage =
        "linear-gradient(rgba(7,17,28,.25), rgba(7,17,28,.82)), url('" + url + "')";
      hero.style.backgroundSize = "cover";
      hero.style.backgroundPosition = "center";
    };
    probe.src = url;
  }

  function appendSignalNote(text) {
    const btns = document.querySelector(".btns");
    if (!btns) return;
    const badge = document.createElement("p");
    badge.style.cssText =
      "font-size:11px;letter-spacing:2px;text-transform:uppercase;" +
      "color:var(--muted);margin-top:16px;opacity:.6;";
    badge.textContent = text;
    btns.after(badge);
  }

  load();
})();
