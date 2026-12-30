<p align="center">
  <img src=".github/readme/icon.png" width="128" alt="OpenTempl">
</p>

<h1 align="center">OpenTempl</h1>

<p align="center">
  The free, open source Canva alternative for posters, social posts and slides.<br>
  No account, no paywall, and your designs stay on your computer.
</p>

<p align="center">
  <a href="https://opentempl.org"><b>opentempl.org</b></a>
  &nbsp;·&nbsp;
  <a href="#install-the-desktop-app">Desktop app</a>
  &nbsp;·&nbsp;
  <a href="#features">Features</a>
  &nbsp;·&nbsp;
  <a href="CONTRIBUTING.md">Contribute</a>
</p>

<p align="center">
  <a href="#install-the-desktop-app"><img alt="Web, macOS, Windows and Linux" src="https://img.shields.io/badge/Web%20%7C%20macOS%20%7C%20Windows%20%7C%20Linux-555?style=flat-square"></a>
  <a href="LICENSE"><img alt="MIT licence" src="https://img.shields.io/badge/license-MIT-555?style=flat-square"></a>
  <a href="https://x.com/fsconfig"><img alt="Follow @fsconfig on X" src="https://img.shields.io/badge/follow-%40fsconfig-555?style=flat-square&logo=x&logoColor=white"></a>
</p>

<p align="center">
  <a href="https://x.com/fsconfig">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset=".github/readme/made-by-dark.svg">
      <img src=".github/readme/made-by-light.svg" width="178" height="44" alt="Made by Noah, @fsconfig on X">
    </picture>
  </a>
</p>

<p align="center">
  <img src=".github/readme/screenshot.webp" width="100%" alt="The OpenTempl editor with an annual report deck open: the template library on the left and the title slide on the canvas, a huge red 25 beside the heading.">
</p>

OpenTempl is for the things people make every week: a gig poster, an Instagram post, a menu, a set of slides. Start from a template or a blank page, and change the words, colours and photos until it is yours. Transparent PNG, SVG export, background removal and brand colours are all included.

<p align="center">
  <a href="https://opentempl.org/templates"><img src=".github/readme/templates.webp" width="100%" alt="Sixteen OpenTempl templates side by side: posters, stories, square posts and slides in Swiss, Bauhaus, art deco, riso, pixel and brutalist styles."></a>
</p>

<p align="center">
  <sub>16 of the 337 templates. <a href="https://opentempl.org/templates">Browse the library</a></sub>
</p>

## Features

<table>
  <tr>
    <td width="130" valign="top"><b>Templates</b></td>
    <td width="100%">337 templates in 34 styles, from Swiss grid and brutalist to riso zine and quiet luxury, with 12 full presentation decks. Each one adapts to the page size you pick.</td>
  </tr>
  <tr>
    <td width="130" valign="top"><b>Editor</b></td>
    <td width="100%">Pages, layers, smart guides, text effects, charts, tables, a vector pen and photo editing. A design check flags low contrast, tiny text and soft photos.</td>
  </tr>
  <tr>
    <td width="130" valign="top"><b>Presenting</b></td>
    <td width="100%">Page animation, speaker notes and Present mode.</td>
  </tr>
  <tr>
    <td width="130" valign="top"><b>Generate</b></td>
    <td width="100%">Describe a design and it opens as layers you can edit, using your own OpenAI or OpenRouter key. Without a key, OpenTempl writes the prompt for ChatGPT and you bring the picture back.</td>
  </tr>
  <tr>
    <td width="130" valign="top"><b>Photos</b></td>
    <td width="100%">Search Unsplash inside the editor, or use the photos and textures that ship with the app. My Assets keeps anything you want to use again.</td>
  </tr>
  <tr>
    <td width="130" valign="top"><b>Sharing</b></td>
    <td width="100%">Send one link and edit together, with cursors. Changes travel through an end to end encrypted relay that cannot read your design.</td>
  </tr>
  <tr>
    <td width="130" valign="top"><b>Import</b></td>
    <td width="100%">PDF and PowerPoint, with editable text.</td>
  </tr>
  <tr>
    <td width="130" valign="top"><b>Export</b></td>
    <td width="100%">PNG, JPG, PDF, SVG, PowerPoint and GIF, plus video of animated pages.</td>
  </tr>
  <tr>
    <td width="130" valign="top"><b>Offline</b></td>
    <td width="100%">Works without a connection after the first load, and saves your designs on your device.</td>
  </tr>
</table>

Not here yet: team workspaces, a phone app and CMYK output.

## Install the desktop app

OpenTempl runs in the browser at [opentempl.org](https://opentempl.org) with nothing to install. The desktop app gives the whole editor its own window. One line installs the latest release and checks it against the release checksums, and the same line updates it later.

**macOS and Linux**

```sh
curl -fsSL https://opentempl.org/install.sh | sh
```

**Windows**

```powershell
irm https://opentempl.org/install.ps1 | iex
```

<details>
<summary><b>Download the files instead</b></summary>
<br>

Get them from [opentempl.org/download](https://opentempl.org/download) or the [latest release](https://github.com/noah-thing/opentempl/releases/latest). They are not notarized yet, so your system asks before it opens them the first time.

- **macOS:** open the app once, then go to System Settings, Privacy & Security, and choose Open Anyway.
- **Windows:** choose More info, then Run anyway.

The one line install skips that step. You can read both scripts first: [install.sh](apps/editor/public/install.sh) and [install.ps1](apps/editor/public/install.ps1). On Linux the script uses apt on Ubuntu and Debian, and installs into your home folder elsewhere.

</details>

## Connect an AI assistant

Claude, ChatGPT, Cursor and other assistants can design in OpenTempl through its MCP server. They search the templates, build and edit a design, check a preview of each change, and give you a link that opens the result in the editor. Add this address as a connector:

```
https://opentempl.org/api/mcp
```

It is free and needs no key. See the [setup for each app](https://opentempl.org/mcp).

## Run from source

You need Node.js 22 or newer. The editor opens on `http://localhost:5181`.

```sh
git clone https://github.com/noah-thing/opentempl.git
cd opentempl
npm install
npm run dev
```

<details>
<summary><b>What is in this repository</b></summary>
<br>

<table>
  <tr>
    <td width="130" valign="top"><b><a href="apps/editor">apps/editor</a></b></td>
    <td width="100%">The editor, in React, TypeScript, Yjs and Vite. opentempl.org serves this.</td>
  </tr>
  <tr>
    <td width="130" valign="top"><b><a href="apps/editor/templates">apps/editor/templates</a></b></td>
    <td width="100%">The template library as source code, one file per style.</td>
  </tr>
  <tr>
    <td width="130" valign="top"><b><a href="apps/desktop">apps/desktop</a></b></td>
    <td width="100%">Electron shell for macOS, Windows and Linux.</td>
  </tr>
  <tr>
    <td width="130" valign="top"><b><a href="apps/site">apps/site</a></b></td>
    <td width="100%">An earlier marketing site, no longer deployed.</td>
  </tr>
  <tr>
    <td width="130" valign="top"><b><a href="api">api</a></b></td>
    <td width="100%">Vercel functions: the Unsplash proxy and the MCP endpoint.</td>
  </tr>
  <tr>
    <td width="130" valign="top"><b><a href="mcp">mcp</a></b></td>
    <td width="100%">The MCP server: tools, design guide and draft format.</td>
  </tr>
  <tr>
    <td width="130" valign="top"><b><a href="drafts">drafts</a></b></td>
    <td width="100%">Cloudflare Worker that keeps MCP designs until you open them, and renders their previews.</td>
  </tr>
  <tr>
    <td width="130" valign="top"><b><a href="sync">sync</a></b></td>
    <td width="100%">Cloudflare Worker for the encrypted sharing relay.</td>
  </tr>
  <tr>
    <td width="130" valign="top"><b><a href="stats">stats</a></b></td>
    <td width="100%">Cloudflare Worker for the anonymous counts and the email list.</td>
  </tr>
  <tr>
    <td width="130" valign="top"><b><a href="seo">seo</a></b></td>
    <td width="100%">Generator for the static pages on opentempl.org.</td>
  </tr>
  <tr>
    <td width="130" valign="top"><b><a href="scripts">scripts</a></b></td>
    <td width="100%">Template build tools.</td>
  </tr>
  <tr>
    <td width="130" valign="top"><b><a href="qa">qa</a></b></td>
    <td width="100%">Playwright scripts that drive the editor.</td>
  </tr>
</table>

</details>

## Privacy

There is no account. Your designs stay on your device unless you share one, and then OpenTempl encrypts it first. If you connect an AI assistant, the designs it makes wait on the OpenTempl server so you can open them.

OpenTempl counts anonymously how many copies are in use, how many are open right now, and how often a few actions happen, such as an export. Switch the counts off under File, Share anonymous counts. [docs/PRIVACY.md](docs/PRIVACY.md) lists everything the app sends.

## Contributing

Bug reports, fixes and new templates are welcome. Please open an issue before you start anything large.

<table>
  <tr>
    <td width="130" valign="top"><b><a href="CONTRIBUTING.md">Contributing</a></b></td>
    <td width="100%">Setup, checks and how to add a template.</td>
  </tr>
  <tr>
    <td width="130" valign="top"><b><a href="docs/ARCHITECTURE.md">Architecture</a></b></td>
    <td width="100%">How the document, renderer, sharing and templates fit together.</td>
  </tr>
  <tr>
    <td width="130" valign="top"><b><a href="SECURITY.md">Security</a></b></td>
    <td width="100%">How to report a security problem in private.</td>
  </tr>
  <tr>
    <td width="130" valign="top"><b><a href="https://github.com/noah-thing/opentempl/releases">Releases</a></b></td>
    <td width="100%">Installers and notes for each version.</td>
  </tr>
</table>

## License

OpenTempl is released under the [MIT License](LICENSE). You can use it, change it, share it and sell it, as long as the copyright and licence notice stay with it. The designs you make are yours.

<table>
  <tr>
    <th align="left" width="38%">What</th>
    <th align="left" width="62%">Terms</th>
  </tr>
  <tr>
    <td>Code and templates</td>
    <td><a href="LICENSE">MIT</a></td>
  </tr>
  <tr>
    <td>Photos, objects and textures in the <a href="apps/editor/public/library">library</a></td>
    <td>Made for OpenTempl, free to use for anything</td>
  </tr>
  <tr>
    <td>Fonts from Google Fonts</td>
    <td>The <a href="https://developers.google.com/fonts/faq">open licence</a> of each family</td>
  </tr>
  <tr>
    <td>Icons from Iconify</td>
    <td>The <a href="https://icon-sets.iconify.design">licence of each icon set</a></td>
  </tr>
  <tr>
    <td>Photos you place from Unsplash</td>
    <td><a href="https://unsplash.com/license">Unsplash License</a>, with credit to the photographer</td>
  </tr>
  <tr>
    <td>Background removal model, <a href="https://github.com/ZhengPeng7/BiRefNet">BiRefNet</a></td>
    <td>MIT</td>
  </tr>
</table>

<p align="center">
  <br>
  <sub>Copyright © 2026 Noah. OpenTempl is not affiliated with Canva.</sub>
</p>
