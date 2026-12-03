'use strict';
// ---------- classes: pick a role, hit harder with its weapons, and charge an ultimate ----------
// Damage you deal (and a little time) fills the ultimate meter; press X (or the ULT button) when it is full.
const CLASS_BONUS = 1.2; // damage with your own class's weapons
const ULT = { perDmg: 1 / 3.5, perKill: 12, perSec: .9 }; // meter is 0..100
const CLASSES = {
  assault: {
    name: 'Assault', color: '#ffb238', icon: 'warden', blurb: 'Rifles, carbines and SMGs hit 20% harder.',
    guns: ['warden', 'vandal', 'tempest', 'striker', 'hornet', 'viper', 'swarm'],
    ult: { id: 'overdrive', name: 'Overdrive', blurb: '6 seconds of faster fire, endless ammo and extra speed.' },
  },
  sniper: {
    name: 'Sniper', color: '#5cd2ff', icon: 'longbow', blurb: 'Snipers, marksman rifles, crossbow and revolver hit 20% harder.',
    guns: ['longbow', 'thunder', 'ranger', 'quarrel', 'arclight', 'judge'],
    ult: { id: 'rail', name: 'Deadeye', blurb: 'For 6 seconds every shot is a rail that pierces walls and enemies.' },
  },
  samurai: {
    name: 'Samurai', color: '#ff4d6d', icon: 'katana', blurb: 'Katana, blades, scythe and hammer hit 20% harder.',
    guns: ['katana', 'saber', 'scythe', 'cleaver', 'sledge', 'blade'],
    ult: { id: 'storm', name: 'Blade Storm', blurb: 'Flash through up to 4 nearby enemies, slashing each one.' },
  },
  heavy: {
    name: 'Heavy', color: '#9be04f', icon: 'thumper', blurb: 'Shotguns, machine guns, launchers and flame hit 20% harder.',
    guns: ['breaker', 'hailstorm', 'ripper', 'mauler', 'goliath', 'thumper', 'comet', 'nova', 'scorcher', 'buzz'],
    ult: { id: 'strike', name: 'Airstrike', blurb: 'Call 7 rockets down on the spot you aim at.' },
  },
};
const CLASS_IDS = Object.keys(CLASSES);
const CLASS_OF = {}; for (const k of CLASS_IDS) for (const g of CLASSES[k].guns) CLASS_OF[g] = k;
// weapons bots like to carry for each class
const BOT_KIT = { assault: ['warden', 'striker', 'vandal', 'hornet'], sniper: ['ranger', 'longbow', 'thunder'], samurai: ['katana', 'saber', 'scythe'], heavy: ['breaker', 'mauler', 'hailstorm', 'thumper'] };
// the rocket the airstrike drops (shares the launcher's look and network id)
const STRIKE_W = Object.assign({}, WEAPONS.comet, { dmg: 75, radius: 135, speed: 1700, name: 'Airstrike' });
function railDmg(w) { return Math.max(60, w.dmg * (w.pellets || 1)) * 1.3; }
