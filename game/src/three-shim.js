// three-shim.js — Three.js r128 dimuat sebagai script global (vendor/three.min.js);
// modul ES mengimpor objek THREE dari sini supaya tidak ada URL network.
export const THREE = window.THREE;
export default window.THREE;
