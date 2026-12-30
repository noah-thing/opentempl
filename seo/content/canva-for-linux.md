---
slug: canva-for-linux
title: Canva for Linux: a free, open source design app
meta: Canva lists no desktop app for Linux. OpenTempl is a free Canva alternative with a .deb and an AppImage. Works offline, no account, MIT licence.
h1: Looking for Canva on Linux?
crumb: Linux
type: guide
og: canva-for-linux
cover: xerox-gig-flyer
published: 2026-12-30
shot: poster
start: /download
startLabel: Install on Linux
second: Try it in the browser|/#/start
strip: xerox-gig-flyer,tech-dot-matrix,swiss-circle-grid,riso-img-fish-fair,receipt-market-poster
---
Canva's download page lists apps for Windows, Mac, iOS, Android and Chromebook, and none for Linux. You can use Canva in a Linux browser. If you want a design app that installs on your computer and works offline, OpenTempl has a .deb package and an AppImage.

OpenTempl is free and open source, with {{templates}} templates for posters, social posts, slides and menus. It is not affiliated with Canva. We read Canva's download page in December 2026.

## Install it

Open a terminal and paste this:

```
curl -fsSL https://opentempl.org/install.sh | sh
```

On Ubuntu and Debian the script installs the .deb with apt. On Fedora, Arch and other distributions it unpacks the AppImage into your home folder and adds OpenTempl to your apps. It compares the file with the release's checksums before it installs anything, and you can [read the script](/install.sh) first.

You can also download the [.deb or the AppImage](/download) yourself. The builds are for x86_64.

## What works on Linux

The editor is the same code as on Mac and Windows:

- {{templates}} templates, layers, a vector pen, charts, tables, QR codes and {{fonts}} Google Fonts, plus any font file you add.
- Export to PNG, SVG, print PDF with bleed, PowerPoint and GIF.
- Background removal on your own computer.
- PowerPoint and PDF files open with editable text.
- Designs saved on your disk, and no login.

## Other ways to design on Linux

| Tool | Good for | Templates | Offline |
|---|---|---|---|
| OpenTempl | Posters, posts, slides and menus from templates | {{templates}} | Yes |
| Canva in a browser | The same work with a much larger library | A very large library | You need a connection |
| Inkscape | Logos and illustration | Few | Yes |
| Scribus | Books, magazines and long print documents | Few | Yes |
| GIMP | Photo editing | None | Yes |
| Krita | Painting | None | Yes |

## Remove it

If apt installed it, run `sudo apt remove opentempl`. Otherwise delete `~/.local/share/opentempl` and `~/.local/bin/opentempl`.

## FAQ

**Does Canva have a Linux app?**
We found none on Canva's download page in December 2026. The Canva apps in the Snap store are unofficial wrappers around the website.

**Does OpenTempl run on Arch and Fedora?**
Yes. The install script uses the AppImage there and puts it in your home folder, so it needs no root access.

**Is there a build for ARM?**
Not yet. On an ARM computer, use OpenTempl in your browser. It works offline there too, once it has loaded.

**Is it free?**
Yes. There is no paid plan and no watermark, and the licence is MIT.
