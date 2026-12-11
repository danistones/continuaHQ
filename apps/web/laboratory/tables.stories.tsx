import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { DataTable } from "@ingot/data-table";
import { ExceptionsTable } from "@ingot/axon/ExceptionsTable";
import { MembersTable } from "@ingot/axon/MembersTable";
import { AuditTable } from "@ingot/axon/AuditTable";
import { RunsTable } from "@ingot/axon/RunsTable";
import { SourcesTable } from "@ingot/axon/SourcesTable";
import { QueueList } from "@ingot/axon/QueueList";
import { SortMenu } from "@ingot/axon/SortMenu";
import { RoleMenu } from "@ingot/axon/RoleMenu";
import { Frame } from "./frame";
import { APPLICATIONS } from "./fixtures";

const meta = { title: "Data tables/Tables", parameters: { layout: "fullscreen" } } satisfies Meta;
export default meta;
type Story = StoryObj;

export const Populated: Story = { render: () => <Frame><DataTable rows={APPLICATIONS} /></Frame> };
export const PartiallyPopulated: Story = { name: "Partially populated", render: () => <Frame><DataTable rows={APPLICATIONS.slice(0, 2)} /></Frame> };
export const EmptyTable: Story = { name: "Empty", render: () => <Frame><DataTable rows={[]} /></Frame> };
export const Exceptions: Story = { render: () => <Frame><div className="overflow-auto"><ExceptionsTable /></div></Frame> };
export const Members: Story = { render: () => <Frame><div className="overflow-auto"><MembersTable /></div></Frame> };
export const Audit: Story = { render: () => <Frame><div className="overflow-auto"><AuditTable /></div></Frame> };
export const Runs: Story = { render: () => <Frame><div className="overflow-auto"><RunsTable /></div></Frame> };
export const Sources: Story = { render: () => <Frame><div className="overflow-auto"><SourcesTable /></div></Frame> };
export const Queue: Story = { render: () => <Frame><QueueList /></Frame> };
export const Sort: Story = { render: () => <Frame><SortMenu /></Frame> };
export const Roles: Story = { render: () => <Frame><RoleMenu /></Frame> };
