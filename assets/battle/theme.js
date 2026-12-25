'use strict';
window.applyTheme = () => {
    document.documentElement.style.cssText = PokeType.webColors();
};
window.applyTheme();
document.addEventListener('DOMContentLoaded', () => {
    const button = document.getElementById('theme');
    button.textContent = PokeType.themeLabel();
    button.onclick = () => PokeType.chooseTheme();
});
