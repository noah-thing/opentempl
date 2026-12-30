---
slug: self-hosted-canva-alternative
title: Self hosted Canva alternative without a database
meta: Host OpenTempl, a free Canva alternative, on your own server. It is static files: no database, no accounts, no Docker. MIT licence.
h1: Host your own Canva alternative
crumb: Self hosted
type: guide
og: self-hosted-canva-alternative
cover: academic-orbit-lecture
published: 2026-12-30
shot: deck
second: Source on GitHub|https://github.com/noah-thing/opentempl
strip: corporate-stat-post,academic-orbit-lecture,food-menu-noodle-bar,swiss-calendar-month,kids-build-day
---
OpenTempl is a free, open source design app that you can put on your own server. The whole editor is static files, so any web server will do. You need no database and no user accounts, and there is no container to keep up to date.

It has {{templates}} templates for posters, social posts, slides and menus. Each person's designs stay in their own browser. OpenTempl is not affiliated with Canva.

## Build it

You need Node.js 22 or newer.

```
git clone https://github.com/noah-thing/opentempl.git
cd opentempl
npm install
npm run build
```

The build writes the app to `dist/app`. Copy that folder to your server.

## Serve it

With Caddy, HTTPS included:

```
design.example.com {
  root * /srv/opentempl
  try_files {path} {path}.html
  file_server
}
```

With nginx:

```
server {
  server_name design.example.com;
  root /srv/opentempl;
  location / { try_files $uri $uri.html $uri/ =404; }
}
```

Use HTTPS. Browsers only allow offline use and copying to the clipboard on secure addresses.

To update, pull, build again and copy the folder over the old one. People keep their designs, because those are in their browsers.

## What still talks to other servers

| Part | Where it goes | Your options |
|---|---|---|
| Editing, templates, export | Your server only | Nothing to do |
| Google Fonts | fonts.googleapis.com | Add your own font files in the app |
| Icon search | Iconify | Skip the search. The built in library is local |
| Photo search | A small function in `api/` with your own Unsplash key | Run it on Vercel, or leave photo search off |
| Live sharing | The OpenTempl relay, which holds only encrypted data, and the public PeerJS broker for live cursors | Deploy the Worker in `sync/` and build with `VITE_RELAY_URL` |
| Anonymous counts | The OpenTempl counter | Build with `VITE_STATS_URL=` to send nothing |
| Background removal | Downloads an open model once, then runs on the person's computer | Nothing to do |
| Generate | OpenAI or OpenRouter, with each person's own key | Leave it alone and no prompt is sent |
| Style pictures on the home page and in Generate | Pinterest | Nothing to do |

For a build that sends no counts:

```
VITE_STATS_URL= npm run build
```

## Is this the right tool for a team server?

OpenTempl has no logins, shared folders or roles. It suits a school, a club, a makerspace or an office where people make their own designs and send each other files or share links. If you need accounts and permissions on your own server, look at [HyCanvas](https://github.com/hyscaler/HyCanvas) or [Doory](https://github.com/shaongitbd/doory), which run in Docker with a database.

## FAQ

**Where are designs stored when I host it myself?**
In each person's browser, on their own device. Your server sends out files and stores nothing.

**Do I need Docker?**
No. A folder and a web server are enough. Static hosts such as Netlify and Cloudflare Pages work too.

**Can I put it behind a login?**
Yes, with whatever your web server offers, such as basic auth or single sign on in front of it.

**Can I change the name and the templates?**
Yes. The MIT licence allows it, as long as the licence text stays with the code. Templates are files in `apps/editor/templates`.
