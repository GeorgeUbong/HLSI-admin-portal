"use client";

import { MoreHorizontal, Pencil, Power, Trash2 } from "lucide-react";
import { Menu } from "@base-ui/react/menu";

interface ActionMenuProps {
  label: string;
  onEdit: () => void;
  onDelete: () => void;
  statusAction?: {
    label: string;
    onClick: () => void;
    disabled?: boolean;
  };
}

const itemClassName =
  "flex w-full cursor-default items-center gap-2 rounded-md px-2.5 py-2 text-sm text-foreground outline-none transition-colors data-[highlighted]:bg-muted";

export function ActionMenu({
  label,
  onEdit,
  onDelete,
  statusAction,
}: ActionMenuProps) {
  return (
    <Menu.Root>
      <Menu.Trigger
        aria-label={`Actions for ${label}`}
        className="flex size-9 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
      >
        <MoreHorizontal aria-hidden="true" className="size-5" />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner side="bottom" align="end" sideOffset={4} className="z-50">
          <Menu.Popup className="min-w-40 rounded-lg border border-border bg-white p-1 shadow-lg outline-none">
            <Menu.Item onClick={onEdit} className={itemClassName}>
              <Pencil aria-hidden="true" className="size-4" />
              Edit
            </Menu.Item>
            {statusAction && (
              <Menu.Item
                onClick={statusAction.onClick}
                disabled={statusAction.disabled}
                className={itemClassName}
              >
                <Power aria-hidden="true" className="size-4" />
                {statusAction.label}
              </Menu.Item>
            )}
            <Menu.Item
              onClick={onDelete}
              className={`${itemClassName} text-destructive data-[highlighted]:bg-destructive/10`}
            >
              <Trash2 aria-hidden="true" className="size-4" />
              Delete
            </Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
