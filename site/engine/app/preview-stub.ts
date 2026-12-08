/**
 * Stand-in for the Storybook preview (`.storybook/preview.tsx`) on the site. Story files build their meta with
 * `preview.meta({...})` and each story with `meta.story({...})` (CSF Next). Here those only keep what they were given,
 * in the shape Storybook's own objects have (a meta's `input`; a story's `input` and `meta`), so the site renders the
 * stories without loading Storybook, its addons or the workbench's toolbar decorator.
 */
type Input = Record<string, unknown>;

interface StubMeta {
  input: Input;
  story: (input?: Input) => StubStory;
}
interface StubStory {
  input: Input;
  meta: StubMeta;
}

const preview = {
  meta(input: Input): StubMeta {
    const meta: StubMeta = { input, story: (story = {}) => ({ input: story, meta }) };
    return meta;
  },
};
export default preview;
