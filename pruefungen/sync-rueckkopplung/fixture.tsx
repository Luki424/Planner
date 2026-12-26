import React from 'react';
import { createRoot } from 'react-dom/client';
import { initialState } from '../../src/storage/zustand/kern';
import { hydrate, getState, updateShoppingItem, updateSettings, useAppState } from '../../src/storage/store';
import { SYNCED_COLLECTIONS } from '../../src/domain/types';
import { useSync } from '../../src/sync/useSync';
import { SyncBar } from '../../src/components/SyncBar';
import * as mock from './mock';
localStorage.setItem('planner:firebase',JSON.stringify({apiKey:'synthetic',authDomain:'synthetic.invalid',projectId:'demo-synthetic',appId:'synthetic'}));
hydrate(initialState());
const root = createRoot(document.getElementById('root')!);
function Fixture() {
  const state = useAppState();
  const sync = useSync(true);
  return <section><SyncBar compact={false} sync={sync}/><output id="status">{sync.status}:{String(sync.ausstehend)}</output><output id="shopping">{JSON.stringify(state.shopping)}</output></section>;
}
root.render(<Fixture/>);
(window as any).test = { ...mock, getState, updateShoppingItem, updateSettings, collections:SYNCED_COLLECTIONS, unmount:()=>root.unmount() };
