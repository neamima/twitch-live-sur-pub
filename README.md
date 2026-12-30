# Twitch: Live Over Ads

A small browser extension for Chrome, Edge, Brave and Opera. During an ad, Twitch shrinks the live stream to the top of the chat, muted, and plays the ad in the main player. This extension does the opposite: it mutes the ad and shows the live stream on top of it, full size and with sound.

## Features

- Mutes the ad
- Shows the live stream over the ad, with sound
- Twitch's mute button, `M` key and volume slider control the live stream during the ad
- Restores the normal player and volume when the ad ends

The ad is not blocked: it keeps playing underneath the live stream.

## Install

1. On this page, click **Code**, then **Download ZIP**, and extract it.
2. Open `chrome://extensions` (`edge://extensions` on Edge).
3. Turn on **Developer mode**.
4. Click **Load unpacked** and select the folder that contains `manifest.json`.
5. Reload any Twitch tab that is already open.

Keep the folder: the browser loads the extension from it.

## How it works

1. Four times per second, the extension checks whether Twitch shows its ad label on the main player.
2. If it does, the ad is muted.
3. The small live player is mirrored with `captureStream()` (picture and sound), and the copy is placed over the ad.
4. When the label disappears, the copy is removed and the previous sound settings are restored.

| File | Role |
|---|---|
| `manifest.json` | Declares the extension (Manifest V3), active only on `www.twitch.tv` |
| `content.js` | Detects the ad, handles the sound and the live copy |
| `style.css` | Makes the live copy cover the whole player |

No dependencies, and no data is collected or sent.

## Limitations

- **The chat must stay open.** Without the small live player at the top of the chat, the extension can only mute the ad.
- When the ad ends, the stream may jump back a few seconds, because the main player can be further behind than the small one.
- If Twitch changes its website, the extension may stop working until it is updated.

This is a personal project, not affiliated with Twitch.
