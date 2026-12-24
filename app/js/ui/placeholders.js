// Temporary screen until onboarding (Task 13) exists.
import { registerScreen } from '../screens.js';

registerScreen('browse', {
  mount(root) {
    root.classList.add('ios');
    root.innerHTML = '<h1>Pick your topics</h1>';
  },
  unmount() {},
});
