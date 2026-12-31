(() => {
  'use strict';

  /**
   * Release configuration.
   * Update `fallbackTag` when releasing offline or before GitHub API updates.
   * At runtime, the page checks GitHub Releases API for the latest published tag
   * and updates all version numbers, installer names, and download links automatically.
   */
  const RELEASE_CONFIG = {
    owner: 'ambalavanan-m',
    repo: 'desksprout',
    fallbackTag: '1.1.0',
    assetTemplate: 'DeskSprout.Setup.{version}.exe',
  };

  function stripLeadingV(tag) {
    return String(tag || '').trim().replace(/^v/i, '');
  }

  function buildReleaseInfo(tag, assetName, assetUrl) {
    const cleanTag = String(tag || RELEASE_CONFIG.fallbackTag).trim();
    const version = stripLeadingV(cleanTag) || stripLeadingV(RELEASE_CONFIG.fallbackTag);
    const filename = assetName || RELEASE_CONFIG.assetTemplate.replace('{version}', version);
    const repoUrl = `https://github.com/${RELEASE_CONFIG.owner}/${RELEASE_CONFIG.repo}`;
    const releaseUrl = `${repoUrl}/releases/tag/${encodeURIComponent(cleanTag)}`;
    const downloadUrl =
      assetUrl ||
      `${repoUrl}/releases/download/${encodeURIComponent(cleanTag)}/${encodeURIComponent(filename)}`;

    return {
      tag: cleanTag,
      version,
      displayVersion: `v${version}`,
      filename,
      releaseUrl,
      downloadUrl,
    };
  }

  function applyReleaseInfo(info, statusText) {
    document.querySelectorAll('[data-version]').forEach((el) => {
      el.textContent = info.displayVersion;
    });

    document.querySelectorAll('[data-installer-name]').forEach((el) => {
      el.textContent = info.filename;
    });

    document.querySelectorAll('[data-download-link]').forEach((el) => {
      el.setAttribute('href', info.downloadUrl);
    });

    document.querySelectorAll('[data-release-link]').forEach((el) => {
      el.setAttribute('href', info.releaseUrl);
    });

    const statusEl = document.getElementById('release-status');
    if (statusEl && statusText) {
      statusEl.textContent = statusText;
    }
  }

  async function syncLatestRelease() {
    const fallback = buildReleaseInfo(RELEASE_CONFIG.fallbackTag);
    applyReleaseInfo(fallback, 'GitHub Release');

    const apiUrl = `https://api.github.com/repos/${RELEASE_CONFIG.owner}/${RELEASE_CONFIG.repo}/releases/latest`;
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 5000);

    try {
      const response = await fetch(apiUrl, {
        headers: { Accept: 'application/vnd.github+json' },
        signal: controller.signal,
      });
      if (!response.ok) return;

      const release = await response.json();
      if (!release || !release.tag_name) return;

      const assets = Array.isArray(release.assets) ? release.assets : [];
      const exeAsset =
        assets.find((asset) => /^DeskSprout\.Setup\..+\.exe$/i.test(asset.name || '')) ||
        assets.find((asset) => /\.exe$/i.test(asset.name || ''));

      const latest = buildReleaseInfo(
        release.tag_name,
        exeAsset && exeAsset.name ? exeAsset.name : undefined,
        exeAsset && exeAsset.browser_download_url ? exeAsset.browser_download_url : undefined
      );

      applyReleaseInfo(latest, 'Latest on GitHub');
    } catch {
      // Offline or rate-limited: keep fallback release links intact.
    } finally {
      window.clearTimeout(timer);
    }
  }

  function initThemeToggle() {
    const STORAGE_KEY = 'desksprout-site-theme';
    const root = document.documentElement;
    const toggle = document.getElementById('theme-toggle');

    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') {
      root.setAttribute('data-theme', saved);
    }

    if (!toggle) return;
    toggle.addEventListener('click', () => {
      const next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
      root.setAttribute('data-theme', next);
      window.localStorage.setItem(STORAGE_KEY, next);
    });
  }

  function initLightbox() {
    const lightbox = document.getElementById('lightbox');
    const img = document.getElementById('lightbox-img');
    const caption = document.getElementById('lightbox-caption');
    const closeBtn = document.getElementById('lightbox-close');
    if (!lightbox || !img || !caption || !closeBtn) return;

    function close() {
      lightbox.hidden = true;
      img.setAttribute('src', '');
      img.setAttribute('alt', '');
      caption.textContent = '';
    }

    document.querySelectorAll('[data-lightbox]').forEach((trigger) => {
      trigger.addEventListener('click', () => {
        const src = trigger.getAttribute('data-lightbox') || '';
        const text = trigger.getAttribute('data-caption') || '';
        img.setAttribute('src', src);
        img.setAttribute('alt', text);
        caption.textContent = text;
        lightbox.hidden = false;
        closeBtn.focus();
      });
    });

    closeBtn.addEventListener('click', close);
    lightbox.addEventListener('click', (event) => {
      if (event.target === lightbox) close();
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !lightbox.hidden) close();
    });
  }

  initThemeToggle();
  initLightbox();
  syncLatestRelease();
})();
