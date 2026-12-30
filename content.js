// Pendant une pub Twitch : grand lecteur = pub, petit lecteur en haut du chat = live.
// On coupe le son de la pub et on affiche une copie du live par-dessus.

const LECTEUR = ".persistent-player"; // le grand lecteur
const PETIT_LECTEUR = ".pbyp-player-instance video"; // le live en haut du chat
// Ces éléments n'existent que si la pub passe dans le grand lecteur.
const ETIQUETTE_PUB = '[data-a-target="video-ad-label"], [data-a-target="video-ad-countdown"], ' +
  '[data-a-target="ad-countdown-progress-bar"]';
const BOUTON_MUET = '[data-a-target="player-mute-unmute-button"]';
const CURSEUR_VOLUME = '[data-a-target="player-volume-slider"]';

let pub = null;          // la vidéo de la pub (null = pas de pub en cours)
let live = null;         // la vidéo du petit lecteur
let copie = null;        // notre copie du live, affichée en grand
let volume = 0.5;        // volume choisi par l'utilisateur
let muet = false;        // l'utilisateur veut-il le live muet ?
let sonBloque = false;   // le navigateur refuse le son avant un premier clic
let finPub = 0;          // moment où l'étiquette de pub a disparu

function debutPub(video) {
  volume = video.volume;
  muet = video.muted;
  couperSon(video);
}

function couperSon(video) {
  pub?.removeEventListener("volumechange", volumeChange);
  pub = video;
  pub.muted = true;
  pub.addEventListener("volumechange", volumeChange);
}

function arretPub() {
  pub.removeEventListener("volumechange", volumeChange);
  retirerCopie();
  pub.muted = muet;
  if (!muet) {
    // Twitch remet son propre volume juste après : on attend un peu avant d'appliquer le nôtre.
    const video = pub;
    setTimeout(() => { if (!pub) video.volume = volume; }, 300);
  }
  pub = null;
}

// Si Twitch remet le son de la pub, on le recoupe aussitôt.
function volumeChange() {
  if (!pub.muted) pub.muted = true;
}

function reglerSon() {
  if (!copie) return;
  copie.volume = volume;
  copie.muted = muet || sonBloque;
}

function trouverLive() {
  const video = document.querySelector(PETIT_LECTEUR);
  return video && !video.paused && video.videoWidth > 0 ? video : null;
}

function afficherCopie(video) {
  live = video;
  copie = document.createElement("video");
  copie.id = "live-sur-pub";
  copie.srcObject = live.captureStream();
  reglerSon();
  pub.after(copie); // au-dessus de la pub, mais sous les boutons de Twitch
  copie.play().catch((erreur) => {
    if (erreur.name !== "NotAllowedError" || !copie) return;
    sonBloque = true;
    reglerSon();
    copie.play().catch(() => {});
  });
}

function retirerCopie() {
  if (copie) {
    copie.srcObject = null;
    copie.remove();
  }
  copie = live = null;
}

function verifier() {
  const lecteur = document.querySelector(LECTEUR);
  const video = lecteur?.querySelector("video:not(#live-sur-pub)");
  const pubVisible = !!video && !!lecteur.querySelector(ETIQUETTE_PUB);

  if (pub && video && pub !== video) couperSon(video); // Twitch a remplacé son lecteur
  if (pubVisible) {
    finPub = 0;
    if (!pub) debutPub(video);
  } else if (pub) {
    // Petit délai : l'étiquette peut disparaître un instant entre deux pubs.
    finPub ||= Date.now();
    if (Date.now() - finPub > 700) arretPub();
  }
  if (!pub) return;

  const trouve = trouverLive();
  if (trouve !== live || (copie && !copie.isConnected)) {
    retirerCopie();
    if (trouve) afficherCopie(trouve);
  }
  // Le son vient de la copie : le petit lecteur reste muet pour éviter l'écho.
  if (live) live.muted = true;
}

// Pendant la pub, le bouton muet, la touche M et le curseur de volume de Twitch
// commandent le live. On bloque l'action d'origine, qui agirait sur la pub.
function commande(e) {
  if (sonBloque && e.type !== "input") {
    sonBloque = false; // premier geste de l'utilisateur : le son est autorisé
    reglerSon();
  }
  if (!pub) return;

  const ecritDansLeChat = e.target.closest("input:not([type=range]), textarea, [contenteditable=true]");
  const toucheM = e.type === "keydown" && e.key.toLowerCase() === "m" &&
    !e.ctrlKey && !e.altKey && !e.metaKey && !ecritDansLeChat;
  const boutonMuet = e.type === "click" && e.target.closest(BOUTON_MUET);
  const curseur = e.type === "input" && e.target.closest(CURSEUR_VOLUME);

  if (toucheM || boutonMuet) {
    muet = !muet;
    volume ||= 0.5; // Twitch met le volume à 0 quand il est muet
  } else if (curseur) {
    volume = Number(curseur.value);
    muet = volume === 0;
  } else {
    return;
  }
  e.stopImmediatePropagation();
  reglerSon();
}

for (const type of ["click", "keydown", "input"]) {
  document.addEventListener(type, commande, true);
}

setInterval(verifier, 250);
