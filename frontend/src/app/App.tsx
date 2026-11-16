import { useDemoInventory } from "@/demo/useDemoInventory";
import { AppShell } from "@/shared/ui";
import { getPageMeta } from "./pageMeta";
import { useRouteFocus } from "./useRouteFocus";
import { AppRoutes } from "./routing/AppRoutes";
import { matchAppRoute } from "./routing/routes";
import { useItemDetailNavigation } from "./routing/useItemDetailNavigation";
import { DemoItemDetailRoute } from "@/demo/DemoItemDetailRoute";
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
  const isItem =
    currentRoute.name === "item-detail" || currentRoute.name === "item-edit";
  const modalOpen = formOpen || isItem;
  // Direct entries use a collection background without inventing a history origin.
  const pageLocation =
    modalOpen && !origin
      ? {
          ...location,
          pathname: currentRoute.name.startsWith("item-")
            ? "/items"
            : "/warehouses",
          search: "",
          hash: "",
          state: null,
        }
      : backgroundLocation;
  const { title, description } = getPageMeta(
    matchAppRoute(pageLocation.pathname),
  );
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
    modalOpen,
  );

  return (
    <AppShell
      currentPath={pageLocation.pathname}
      breadcrumbs={[{ label: "Workspace" }, { label: title }]}
    >
      <p className="demo-notice">
        Demo data — changes reset on reload. <a href="/items">Open live data</a>
      </p>
      {!modalOpen && feedback}
      <AppRoutes
        data={data}
        title={title}
        description={description}
        location={pageLocation}
        onOpenItem={openItem}
        onOpenForm={openForm}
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
      {currentRoute.name === "item-detail" && (
        <DemoItemDetailRoute
          itemId={currentRoute.itemId}
          onClose={closeItem}
          onEdit={editItem}
          feedback={feedback}
          onDelete={returnAfterDelete ?? (() => {})}
        />
      )}
      {currentRoute.name === "item-edit" && (
        <ItemEditRoute
          warehouses={data.warehouses}
          itemId={currentRoute.itemId}
          onClose={closeItem}
          onCancel={returnToDetail}
          onSaved={savedItem}
        />
      )}
    </AppShell>
  );
}

export default App;
