import { FlaskConical } from "lucide-react";
import { Tag } from "../ui/Tag";

export function SyntheticBadge() {
  return (
    <Tag tone="warning" Icon={FlaskConical}>
      Data sintetis
    </Tag>
  );
}
