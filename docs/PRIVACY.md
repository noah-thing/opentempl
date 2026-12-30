# Privacy

OpenTempl has no accounts. Your designs, photos and files stay on your computer unless you share a design with a link. This page lists everything that does leave it, and nothing else does.

## Anonymous counts

The first time you open OpenTempl it makes a random ID (a UUID) and keeps it in your browser's storage, under `opentempl:install`. It is not based on you, your device or your network.

**Once a day** the app sends the ID, the OpenTempl version, and one of `web`, `mac`, `win` or `linux`. This gives the daily, weekly and monthly count of active installs.

**When you do one of these things** the app sends the ID and the name of the action: `design_created`, `template_opened`, `export`, `generate_used`, `chatgpt_used`, `photo_placed`, `mcp_opened` (you opened a design an assistant made), `share_started` (you made a share link), `present_used`, and `collab_active` (someone else is in the design with you, sent at most once a day). The server adds one to that day's count for that name and keeps nothing else about the action. It does not know which template, which photo, what format, who you share with or what the design contained.

**While OpenTempl is open and on screen** it sends a message every five minutes, without the ID. The message says that one more copy is open, and whether someone else is in the design. The server keeps two totals for each five minutes and deletes them after two days.

**What the server stores.** A SHA-256 hash of your ID (never the ID itself), the day it first and last appeared, its version and platform, and the list of days it was active. IP addresses are not stored and requests are not logged. To stop one network from flooding the counts, a one way hash of the address, mixed with the day and a server secret, is kept next to a counter for about three days and then deleted. It means nothing from one day to the next and cannot be turned back into an address.

Search engines and automated browsers are not counted.

**What is never sent:** your name, email, files, designs, text, photos, prompts, API keys or anything you typed.

### Turning counts off

In the editor open File and untick **Share anonymous counts**. Nothing is sent after that. Counts are also off whenever your browser sends Do Not Track, and in local development builds. To remove the ID as well, clear the site's storage in your browser.

## Shared designs

Sharing a design is the one time a copy of it leaves your device, and it leaves encrypted. When you copy a share link, OpenTempl makes a random key and puts it in the link after the `#`, which browsers never send to any server. Every change is encrypted on your device with a key derived from that secret (AES-GCM) before it is uploaded to the OpenTempl relay, a Cloudflare Worker with one Durable Object per shared design. The relay stores and forwards those encrypted blobs so changes reach people who open the link later. It cannot read them, because it never has the key.

**What the relay sees:** a room ID (a one way hash derived from the secret), the size and timing of encrypted messages, and the network address of whoever connects, which Cloudflare handles as it does for any request. Nothing is logged by the Worker. Design contents, titles, text, photos, names and cursors are not visible to it. Cursors and names go only between browsers over WebRTC.

**What it keeps:** the encrypted log of changes, at most 50 MB per shared design. A shared design is deleted from the relay when you choose **Stop sharing**, and automatically after 90 days with no one connecting or editing.

**What follows from the link being the key:** anyone who has the link can read and edit the design, and anyone you give it to can pass it on. Stop sharing, then share again, to get a new link. Everyone who opened the design keeps their own copy on their device. Video clips are not part of the synced design and stay on the device that added them.

The code is in [`sync/`](../sync) and [`apps/editor/src/collab/`](../apps/editor/src/collab).

## Designs made by an assistant (MCP)

If you connect an AI assistant to the OpenTempl MCP server (`opentempl.org/api/mcp`), the designs it makes are not on your device yet: the assistant sends the steps that build each one (the template it started from, the words, colours, positions and photo links) to the server, which keeps them in a Cloudflare D1 database so the design's link can open it. Anyone with that link can open the design, the same as a share link; the id in it is random. A design is deleted 90 days after its last change. Nothing about who asked for it is stored: no account, name or address. To draw previews for the assistant, the same Worker opens the editor in a headless browser (Cloudflare Browser Rendering), which fetches the photos the design uses.

Opening the link builds an ordinary design on your device. From then on it is like any other design, and changes you make stay on your device. The code is in [`mcp/`](../mcp), [`api/mcp.ts`](../api/mcp.ts) and [`drafts/`](../drafts).

## Email list (optional)

The newsletter form in the footer, and the note after your first export, are the only places OpenTempl asks for an email address, and you never need to fill them in. If you do, the server stores the address in lowercase, when you signed up, which form you used, and a random unsubscribe token. The address is used for one thing: telling you when there are new templates, about once a month. It is never sold or shared.

### Unsubscribing

Every email carries a personal unsubscribe link. Opening it deletes your address from the list straight away. If you lose the email, reply to any message from the list and ask to be removed.

## Where it runs

A Cloudflare Worker and a D1 database, with request logging switched off. The code is in [`stats/`](../stats), including the exact tables in `stats/migrations`.

## Other services the app can call

None of these are part of the counts above. As with any request on the internet, each service sees your network address.

- **Fonts** come from Google Fonts the first time you use a family, and are kept for offline use after that. Fonts you upload stay on your device.
- **Photo search** goes through OpenTempl's own `/api/unsplash` route and sends only your search words. The photos load from Unsplash, and placing one tells Unsplash it was used, as their terms ask.
- **Icon search** sends your search words to Iconify.
- **Background removal** runs on your device. It downloads its model once.
- **Generate** sends your prompt and pictures from your browser to OpenAI or OpenRouter, whichever key you add. Your key stays on your device. Some of the reference pictures on that page, on the home page and in the guide to making a poster with ChatGPT load from Pinterest.
- **Live cursors** use the free public PeerJS broker to introduce two browsers. It sees a hash of the room key, never the design.
- **The desktop app** asks GitHub for the number of the newest release when it starts, so it can tell you about an update. It sends nothing about you or your copy.
