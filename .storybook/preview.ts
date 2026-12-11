import type { Preview } from "@storybook/nextjs-vite";
import "../apps/web/app/globals.css";

const preview: Preview = {
  parameters: {
    layout: "fullscreen",
    a11y: { test: "todo" },
  },
  decorators: [
    (Story) => {
      document.documentElement.setAttribute("data-system", "axon");
      return Story();
    },
  ],
};

export default preview;
