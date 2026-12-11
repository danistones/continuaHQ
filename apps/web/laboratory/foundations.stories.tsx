import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Badge } from "@ingot/badge";
import { DeltaChip } from "@ingot/delta-chip";
import { Icon, iconNames } from "@ingot/icons";
import { AvatarGroup } from "@ingot/avatar-group";
import { Frame } from "./frame";
import { STAFF } from "./fixtures";

const meta = { title: "Design foundations/Tokens and icons", parameters: { layout: "fullscreen" } } satisfies Meta;
export default meta;
type Story = StoryObj;

export const Colors: Story = {
  render: () => (
    <Frame>
      <div className="flex flex-wrap gap-3">
        {[
          ["Accent", "bg-fu-accent", "token accent"],
          ["Dark teal", "bg-[var(--fu-brand)]", "token brand"],
          ["Positive", "bg-fu-positive", "token positive"],
          ["Ink", "bg-fu-ink", "token ink"],
          ["Series blue", "bg-fu-series-2", "token series"],
        ].map(([name, swatch, color]) => (
          <div key={name} className="w-36 rounded-fu-md border border-fu-line bg-fu-surface p-3">
            <div className={`mb-2 h-12 rounded-fu-sm ${swatch}`} />
            <p className="text-sm font-medium text-fu-ink">{name}</p>
            <p className="text-xs text-fu-muted">{color}</p>
          </div>
        ))}
      </div>
    </Frame>
  ),
};

export const Badges: Story = {
  render: () => (
    <Frame>
      <div className="flex flex-wrap gap-2">
        <Badge>Neutral</Badge>
        <Badge tone="accent">In review</Badge>
        <Badge tone="positive">Admitted</Badge>
        <Badge tone="warning">Needs review</Badge>
        <Badge tone="negative">Incomplete</Badge>
        <DeltaChip value={4.2} />
        <DeltaChip value={-1.6} />
      </div>
    </Frame>
  ),
};

export const Icons: Story = {
  render: () => (
    <Frame>
      <div className="flex flex-wrap gap-3">
        {iconNames.map((name) => (
          <span key={name} className="inline-flex items-center gap-2 rounded-fu-sm border border-fu-line bg-fu-surface px-2 py-1 text-xs text-fu-ink">
            <Icon name={name} size={18} />
            {name}
          </span>
        ))}
      </div>
    </Frame>
  ),
};

export const Avatars: Story = {
  render: () => (
    <Frame>
      <AvatarGroup names={STAFF} />
    </Frame>
  ),
};
