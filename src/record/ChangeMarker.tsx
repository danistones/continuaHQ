import {
  fieldNames,
  type RecordItem,
  type Field,
} from "../../convex/recordFields";
import { SourceInfo } from "../onboarding/DocumentReading";

export function ChangeMarker({
  item,
  fields,
  includeNote = false,
}: {
  item?: RecordItem;
  fields?: Field[];
  includeNote?: boolean;
}) {
  if (!item?.change) return null;
  const keys = (Object.keys(item.change.values) as Field[]).filter(
    (key) => !fields || fields.includes(key),
  );
  const note = !fields || includeNote ? item.change.note : "";
  if (!keys.length && !note) return null;
  const title =
    keys.length === 1
      ? fieldNames[keys[0]] + " changed"
      : keys.length
        ? "Student changes"
        : "Student note";
  const text = keys.map(
    (k) =>
      (keys.length > 1 ? fieldNames[k] + " · " : "") +
      (item.original[k] || "Blank") +
      " → " +
      (item.values[k] || "Blank"),
  );
  if (note) text.push(note);
  return (
    <SourceInfo
      change
      label={title + " · " + (item.values.code || item.label)}
      text={[
        ...text,
        "Student edit · " + new Date(item.change.at).toLocaleDateString(),
      ].join("\n")}
    />
  );
}
