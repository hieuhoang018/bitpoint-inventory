import { useDemoInventory } from "@/demo/useDemoInventory";
import { AppShell } from "@/shared/ui";
import { getPageMeta } from "./pageMeta";
import { useRouteFocus } from "./useRouteFocus";
import { AppRoutes } from "./routing/AppRoutes";
import { matchAppRoute } from "./routing/routes";
import { useItemDetailNavigation } from "./routing/useItemDetailNavigation";
import { ItemDetailRoute } from "./routing/ItemDetailRoute";
import { ItemEditRoute } from "./routing/ItemEditRoute";
import { FormRoute, isFormRoute } from "./routing/FormRoute";
import { useNotice } from "@/app/useNotice";
import "./App.css";

function App() {
  const {
    location,
    origin,
    backgroundLocation,
    openItem,
    openForm,
    closeItem,
    editItem,
    returnToDetail,
    returnAfterDelete,
  } = useItemDetailNavigation();
  const data = useDemoInventory();

  const currentRoute = matchAppRoute(location.pathname);
  const formOpen = isFormRoute(currentRoute);
  // Preserve the collection-backed create/warehouse modals; direct item edits stay standalone.
  const pageLocation =
    formOpen && !origin
      ? {
          ...location,
          pathname: currentRoute.name === "item-new" ? "/items" : "/warehouses",
          search: "",
          hash: "",
        }
      : backgroundLocation;
  const { title, description } = getPageMeta(
    matchAppRoute(pageLocation.pathname),
  );
  const isItem =
    currentRoute.name === "item-detail" || currentRoute.name === "item-edit";
  const item = isItem
    ? data.items.find((record) => record.id === currentRoute.itemId)
    : null;

  const pageTitle =
    currentRoute.name === "item-edit"
      ? "Edit item"
      : currentRoute.name === "item-detail"
        ? (item?.name ?? "Item no longer exists")
        : title;

  const { notice, showNotice, clearNotice } = useNotice();

  const feedback = notice && (
    <div className="item-save-notice" role="status">
      <p>{notice}</p>
      <button
        type="button"
        onClick={() => clearNotice()}
        aria-label="Dismiss saved message"
      >
        Dismiss
      </button>
    </div>
  );
  function savedItem() {
    showNotice("Item changes saved in demo.");
    returnToDetail?.();
  }
  useRouteFocus(
    location,
    formOpen ? getPageMeta(currentRoute).title : pageTitle,
    origin,
    formOpen,
  );

  return (
    <AppShell
      currentPath={
        formOpen
          ? pageLocation.pathname
          : origin
            ? backgroundLocation.pathname
            : isItem
              ? "/items"
              : location.pathname
      }
      breadcrumbs={[{ label: "Workspace" }, { label: title }]}
    >
      <p className="demo-notice">Demo data — changes reset on reload</p>
      {!origin && feedback}
      <AppRoutes
        data={data}
        title={title}
        description={description}
        location={pageLocation}
        onOpenItem={openItem}
        onCloseItem={closeItem}
        onDelete={returnAfterDelete ?? (() => {})}
        onOpenForm={openForm}
        onEditItem={editItem ?? (() => {})}
        onCancelEdit={returnToDetail ?? (() => {})}
        onSavedItem={savedItem}
      />
      {formOpen && (
        <FormRoute
          key={location.pathname}
          route={currentRoute}
          search={location.search}
          onClose={closeItem}
          onSaved={(message) => {
            showNotice(message);
            closeItem();
          }}
        />
      )}
      {origin && currentRoute.name === "item-detail" && (
        <ItemDetailRoute
          itemId={currentRoute.itemId}
          overlay
          onClose={closeItem}
          onEdit={editItem}
          feedback={feedback}
          onDelete={returnAfterDelete ?? (() => {})}
        />
      )}
      {origin && currentRoute.name === "item-edit" && (
        <ItemEditRoute
          itemId={currentRoute.itemId}
          overlay
          onClose={closeItem}
          onCancel={returnToDetail}
          onSaved={savedItem}
        />
      )}
    </AppShell>
  );
}

export default App;
