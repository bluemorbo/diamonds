import { render } from 'preact';
import './styles.css';
import { NotFoundScreen } from './ui/NotFoundScreen';

const root = document.getElementById('app');

if (root === null) {
  throw new Error('Missing #app element');
}

render(<NotFoundScreen />, root);
