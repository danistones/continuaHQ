import { Button, Icon, Tooltip } from "../ui";
export function TrackButton({ onClick }: { onClick: () => void }) {
  return (
    <Tooltip
      content="Track points and see the files behind each score"
      side="bottom"
    >
      <Button
        type="button"
        variant="secondary"
        leading={<Icon name="FileSearch" size={17} />}
        onClick={onClick}
      >
        Track points
      </Button>
    </Tooltip>
  );
}
