export default {
  test: {
    include: ['docs/examples/vitest-failure/shipping.js'],
    reporters: ['default', 'github-actions'],
  },
};
