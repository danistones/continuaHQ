import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Button } from "@ingot/button";
import { IconButton } from "@ingot/icon-button";
import { Input } from "@ingot/input";
import { SearchField } from "@ingot/search-field";
import { Select } from "@ingot/select";
import { Checkbox } from "@ingot/checkbox";
import { Switch } from "@ingot/switch";
import { FieldEnvironment } from "@ingot/axon/FieldEnvironment";
import { RadioCard } from "@ingot/vigil/RadioCard";
import { Calendar } from "@ingot/auton/Calendar";
import { DateRangePicker } from "@ingot/axon/DateRangePicker";
import { Frame } from "./frame";
import { PROGRAMS } from "./fixtures";

const meta = { title: "Forms and inputs/Controls", parameters: { layout: "fullscreen" } } satisfies Meta;
export default meta;
type Story = StoryObj;

export const Buttons: Story = {
  render: () => (
    <Frame>
      <div className="flex flex-wrap gap-2">
        <Button>Save</Button>
        <Button variant="accent">Continue</Button>
        <Button variant="secondary">Cancel</Button>
        <Button variant="ghost">Skip</Button>
        <Button variant="danger">Remove</Button>
      </div>
    </Frame>
  ),
};

export const ButtonHover: Story = { name: "Hover", render: () => <Frame><Button variant="accent" className="hover:brightness-105">Continue</Button></Frame> };
export const ButtonFocus: Story = { name: "Focus", render: () => <Frame><Button variant="accent" autoFocus>Continue</Button></Frame> };
export const ButtonActive: Story = { name: "Active", render: () => <Frame><Button variant="accent">Pressed action</Button></Frame> };
export const ButtonDisabled: Story = { name: "Disabled", render: () => <Frame><Button disabled>Save</Button></Frame> };
export const ButtonLoading: Story = { name: "Loading", render: () => <Frame><Button disabled>Saving…</Button></Frame> };

export const IconButtons: Story = {
  render: () => (
    <Frame>
      <div className="flex gap-2">
        <IconButton icon="search" label="Search" />
        <IconButton icon="bell" label="Notifications" indicator />
        <IconButton icon="menu" label="Menu" />
      </div>
    </Frame>
  ),
};

function FormDemo({ error }: { error?: string }) {
  const [name, setName] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const message = error ?? (submitted && !name.trim() ? "Student name is required" : undefined);
  return (
    <form
      className="flex max-w-sm flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        setSubmitted(true);
      }}
    >
      <Input label="Student name" value={name} onChange={(event) => setName(event.target.value)} error={message} placeholder="Maya Chen" />
      <Input label="Email" type="email" hint="Used for application updates" placeholder="maya.chen@example.edu" />
      <Button type="submit" variant="accent">Check form</Button>
    </form>
  );
}

export const Inputs: Story = { render: () => <Frame><FormDemo /></Frame> };
export const InputFocus: Story = { name: "Focus", render: () => <Frame><Input label="Student name" autoFocus defaultValue="Maya Chen" /></Frame> };
export const InputDisabled: Story = { name: "Disabled", render: () => <Frame><Input label="Student name" disabled defaultValue="Maya Chen" /></Frame> };
export const ValidationError: Story = { name: "Validation error", render: () => <Frame><FormDemo error="Student name is required" /></Frame> };

export const Search: Story = {
  render: () => (
    <Frame>
      <SearchField placeholder="Search programs" />
    </Frame>
  ),
};

function SelectDemo() {
  const [value, setValue] = useState("nursing");
  return (
    <div className="flex flex-col gap-2">
      <Select options={PROGRAMS} value={value} onValueChange={setValue} ariaLabel="Program" />
      <p className="text-sm text-fu-muted">Selected: {PROGRAMS.find((item) => item.value === value)?.label}</p>
    </div>
  );
}

export const ProgramSelect: Story = { render: () => <Frame><SelectDemo /></Frame> };

export const Checks: Story = {
  render: () => (
    <Frame>
      <div className="flex flex-col gap-3">
        <Checkbox label="Send application updates" defaultChecked />
        <Checkbox label="Selected preference" defaultChecked />
        <Checkbox label="Unavailable option" disabled />
        <Switch label="Email reminders" defaultChecked />
        <Switch label="SMS reminders" />
        <Switch label="Reminders locked" disabled />
      </div>
    </Frame>
  ),
};

export const EnvironmentField: Story = { render: () => <Frame><FieldEnvironment /></Frame> };

export const SessionChoice: Story = {
  render: () => (
    <Frame>
      <div className="flex flex-wrap gap-3">
        <RadioCard title="In-person advising" detail="Harbor campus, 30 minutes" />
        <RadioCard title="Video advising" detail="Remote, 30 minutes" />
      </div>
    </Frame>
  ),
};

export const SessionCalendar: Story = { render: () => <Frame><Calendar /></Frame> };
export const DateRange: Story = { render: () => <Frame><DateRangePicker /></Frame> };
