import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { UploadEvidence } from "@ingot/abotix/UploadEvidence";
import { File } from "@ingot/hue/File";
import { BodyModalBrowseFiles } from "@ingot/spendix/BodyModalBrowseFiles";
import { BodyModalDropFilesHereOrBrowse } from "@ingot/abotix/BodyModalDropFilesHereOrBrowse";
import { UploadDatasetModal } from "@ingot/hue/UploadDatasetModal";
import { IndexedRecordsCard } from "@ingot/axon/IndexedRecordsCard";
import { Frame } from "./frame";

const meta = { title: "Document management/Transcript upload", parameters: { layout: "fullscreen" } } satisfies Meta;
export default meta;
type Story = StoryObj;

export const Empty: Story = { render: () => <Frame><UploadEvidence state="empty" /></Frame> };
export const Uploading: Story = { render: () => <Frame><UploadEvidence state="uploading" /></Frame> };
export const Processing: Story = { render: () => <Frame><UploadEvidence state="processing" /></Frame> };
export const SkeletonLoading: Story = { name: "Skeleton loading", render: () => <Frame><UploadEvidence state="skeleton" /></Frame> };
export const Completed: Story = { render: () => <Frame><UploadEvidence state="completed" /></Frame> };
export const Failed: Story = { render: () => <Frame><UploadEvidence state="failed" /></Frame> };
export const ReviewRequired: Story = { name: "Review required", render: () => <Frame><UploadEvidence state="review" /></Frame> };
export const FileRow: Story = { render: () => <Frame><File /></Frame> };
export const BrowseFiles: Story = { render: () => <Frame><div className="overflow-auto"><BodyModalBrowseFiles /></div></Frame> };
export const DropFiles: Story = { render: () => <Frame><div className="overflow-auto"><BodyModalDropFilesHereOrBrowse /></div></Frame> };
export const DatasetUpload: Story = { render: () => <Frame><div className="overflow-auto"><UploadDatasetModal /></div></Frame> };
export const IndexedRecords: Story = { render: () => <Frame><IndexedRecordsCard /></Frame> };
