import '@testing-library/jest-dom';

// Configure testing-library to use React's act instead of ReactDOMTestUtils
import { configure } from '@testing-library/react';
import { act } from 'react';

// Suppress ReactDOMTestUtils deprecation warnings
configure({ 
  // Use React's act function instead of ReactDOMTestUtils
  asyncUtilTimeout: 5000,
  // Disable automatic cleanup to reduce console noise
  reactStrictMode: false,
});

// Override global act to use React's version
global.act = act;

// Suppress specific console warnings for ReactDOMTestUtils
const originalConsoleError = console.error;
console.error = (...args) => {
  if (
    typeof args[0] === 'string' &&
    args[0].includes('ReactDOMTestUtils.act')
  ) {
    return; // Suppress ReactDOMTestUtils warnings
  }
  originalConsoleError.call(console, ...args);
};