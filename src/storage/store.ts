/*
 * Der zentrale Zustand der App, nach Bereichen aufgeteilt in zustand/.
 *
 * Diese Datei ist die einzige Tür nach außen: Ansichten und Sync importieren
 * weiterhin aus storage/store. Was hier nicht steht, ist innerhalb von
 * zustand/ privat.
 */

export {
  STATE_VERSION,
  configurePersistence,
  flushPersistence,
  hydrate,
  isHydrated,
  getState,
  subscribeToStore,
  applyRemoteCollection,
  applyRemoteSettings,
  useStore,
  useAppState,
  useLastDeletion,
  setTrashAuthor,
  restoreFromTrash,
  deleteFromTrash,
  emptyTrash,
} from './zustand/kern';
export {
  type NewTaskInput,
  addTask,
  updateTask,
  toggleTask,
  deleteTask,
  addTaskList,
  updateTaskList,
  deleteTaskList,
  moveTaskList,
  scheduleTask,
  addFixedBlock,
  updateBlock,
  deleteBlock,
  entferneBloecke,
  unscheduleTask,
  addContext,
  updateContext,
  deleteContext,
  type NewSeriesInput,
  addSeries,
  updateSeries,
  deleteSeries,
  materializeSeries,
} from './zustand/aufgaben';
export {
  type NewExpenseInput,
  addExpense,
  updateExpense,
  deleteExpense,
  addReceipt,
  belegbilderEntfernen,
  deleteReceipt,
  bookDoneAsExpense,
  type NewRecurringInput,
  addRecurringExpense,
  updateRecurringExpense,
  changeRecurringAmount,
  endRecurringExpense,
  deleteRecurringExpense,
  addAusgleich,
  deleteAusgleich,
} from './zustand/kasse';
export {
  addRecipe,
  updateRecipe,
  deleteRecipe,
  addIngredient,
  updateIngredient,
  deleteIngredient,
  setMeal,
  updateMeal,
  clearMeal,
} from './zustand/essen';
export {
  type CalendarImport,
  type ImportOutcome,
  importCalendar,
  removeImportedCalendar,
} from './zustand/kalender';
export {
  type NewShoppingInput,
  addShoppingItem,
  addShoppingItems,
  updateShoppingItem,
  toggleShoppingItem,
  deleteShoppingItem,
  clearDoneShoppingItems,
  setShoppingGang,
} from './zustand/einkauf';
export {
  updateSettings,
  rolloverOpenTasks,
  replaceState,
  resetState,
  tasksForDay,
  blocksForDay,
  backlogTasks,
  taskById,
  contextById,
  overflowingBlocks,
  todayISO,
} from './zustand/allgemein';
export {
  addMember,
  updateMember,
  deleteMember,
  type NewAbsenceInput,
  addAbsence,
  updateAbsence,
  deleteAbsence,
  setLeaveYear,
  addAnniversary,
  updateAnniversary,
  deleteAnniversary,
  addTrip,
  updateTrip,
  deleteTrip,
  addTripItem,
  updateTripItem,
  toggleTripItem,
  deleteTripItem,
} from './zustand/urlaub';
export {
  addBucketItem,
  updateBucketItem,
  toggleBucketItem,
  deleteBucketItem,
  reportPlace,
  clearPlace,
} from './zustand/bucketlist-und-orte';
export {
  addTeilaufgaben,
  toggleTeilaufgabe,
  deleteTeilaufgabe,
  neueTeilaufgabe,
} from './zustand/aufgaben';
export { type KommentarZiel, addKommentar, deleteKommentar } from './zustand/kommentare';
