import React from 'react';
import { Contract, ContractDocument, UserProfile } from '../types';
import { IndianLanguage } from '../i18n/languages';
import { ChatWorkspace } from './askai/ChatWorkspace';

export interface AIAssistantDrawerProps {
  isOpen: boolean;
  onOpen?: () => void;
  onClose: () => void;
  contracts: Contract[];
  documents?: ContractDocument[];
  currentLanguage: IndianLanguage;
  companyName?: string;
  currentUser?: UserProfile | null;
  isAuthenticated?: boolean;
  onOpenAuth?: (mode?: 'login' | 'signup') => void;
  onSelectContract?: (contract: Contract) => void;
}

export const AIAssistantDrawer: React.FC<AIAssistantDrawerProps> = (props) => {
  return <ChatWorkspace {...props} />;
};
