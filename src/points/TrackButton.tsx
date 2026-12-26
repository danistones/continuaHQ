import { Button, DropdownMenu, Icon } from "../ui";

export function StudentTools({
  open,
}: {
  open: (page: "record" | "points") => void;
}) {
  return (
    <DropdownMenu
      trigger={
        <Button
          type="button"
          variant="secondary"
          leading={<Icon name="BookBulk" size={17} />}
          trailing={<Icon name="chevron-down" size={16} />}
        >
          Student tools
        </Button>
      }
      items={[
        {
          label: "Track points",
          icon: "FileSearch",
          onSelect: () => open("points"),
        },
        {
          label: "Student record",
          icon: "BookBulk",
          onSelect: () => open("record"),
        },
      ]}
    />
  );
}
