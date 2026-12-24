import { DefaultContextMenu, DefaultContextMenuContent, GroupMenuItem, TldrawUiMenuGroup, TldrawUiMenuItem, UngroupMenuItem, useEditor, useValue, type TLUiContextMenuProps } from "tldraw";

import { LinkMenuItems } from "../links/LinkMenuItems";
import { addSelectionAndAsk } from "../stamps/AskCategory";
import { WidgetMenuItems } from "../widgets/rightClick";

/** "Add to stamps" (the stamps tray, Edges round item 6; its name and place: GT-114): what is selected becomes a
    sticker, and a small box asks for its category (GT-120). */
function StampMenuItem() {
  const editor = useEditor();
  return <TldrawUiMenuItem id="add-to-stamps" label={"Add to stamps" as never} onSelect={() => void addSelectionAndAsk(editor)} />;
}

/** tldraw's right-click menu with Group and Ungroup first, as in
    Excalidraw (owner, toolbar rework step 4): tldraw has them only inside
    its Edit submenu. Each shows only when it applies. Then the item's link
    (src/links/; owner, 2026-10-23). A live widget's own items stand on top
    (GT-84, src/widgets/rightClick.tsx). On a picture "Add to stamps" is in the
    first group; on anything else it comes after the link. */
export function ContextMenu(props: TLUiContextMenuProps) {
  const editor = useEditor();
  const picked = useValue("what can be a stamp", () => {
    const all = editor.getSelectedShapes();
    if (!all.length) return null;
    return all.every((s) => s.type === "image") ? "pictures" : "things";
  }, [editor]);
  return (
    <DefaultContextMenu {...props}>
      <WidgetMenuItems />
      <TldrawUiMenuGroup id="gauntlet-group">
        {picked === "pictures" && <StampMenuItem />}
        <GroupMenuItem />
        <UngroupMenuItem />
      </TldrawUiMenuGroup>
      <LinkMenuItems />
      {picked === "things" && (
        <TldrawUiMenuGroup id="gauntlet-stamps">
          <StampMenuItem />
        </TldrawUiMenuGroup>
      )}
      <DefaultContextMenuContent />
    </DefaultContextMenu>
  );
}
