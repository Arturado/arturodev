'use client';

import { createContext, useContext, useReducer, useRef, useState, type Dispatch, type RefObject, type SetStateAction } from 'react';
import { initialState, reduceFlow, type Action, type FlowState } from './flow';

type RequestIdentity = { id: string; content: string } | null;
type ContactFlowContextValue = {
  state: FlowState;
  dispatch: Dispatch<Action>;
  requestRef: RefObject<RequestIdentity>;
  inFlightRef: RefObject<boolean>;
  errorCode: number | null;
  setErrorCode: Dispatch<SetStateAction<number | null>>;
};

const ContactFlowContext = createContext<ContactFlowContextValue | null>(null);

export function ContactFlowProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reduceFlow, initialState);
  const requestRef = useRef<RequestIdentity>(null);
  const inFlightRef = useRef(false);
  const [errorCode, setErrorCode] = useState<number | null>(null);
  return <ContactFlowContext.Provider value={{ state, dispatch, requestRef, inFlightRef, errorCode, setErrorCode }}>{children}</ContactFlowContext.Provider>;
}

export function useContactFlow() {
  const context = useContext(ContactFlowContext);
  if (!context) throw new Error('useContactFlow must be used inside ContactFlowProvider');
  return context;
}
