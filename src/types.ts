export interface Author {
  id: string;
  name: string;
  handle: string;
  avatar: string;
  bio: string;
  role: string;
  isVerified?: boolean;
  followerCount?: number;
  followingCount?: number;
  location?: string;
  joinedDate?: string;
}

export interface Comment {
  id: string;
  authorName: string;
  authorAvatar: string;
  authorHandle?: string;
  content: string;
  createdAt: string;
  likes: number;
  isLikedByUser?: boolean;
  replies?: Comment[];
}

export interface Article {
  id: string;
  title: string;
  title_id?: string;
  subtitle: string;
  subtitle_id?: string;
  slug: string;
  content: string;
  content_id?: string;
  summary: string;
  summary_id?: string;
  coverImage: string;
  category: string;
  tags: string[];
  author: Author;
  publishedAt: string;
  updatedAt?: string;
  readTimeMinutes: number;
  views: number;
  claps: number;
  userClaps?: number;
  likes?: number;
  shares?: number;
  isLikedByUser?: boolean;
  isFeatured?: boolean;
  isStaffPick?: boolean;
  isPinned?: boolean;
  status: 'published' | 'draft';
  keyTakeaways?: string[];
  keyTakeaways_id?: string[];
  comments: Comment[];
}

export type ReadingTheme = 'light' | 'sepia' | 'dark';
export type ReadingFont = 'serif' | 'sans';
export type ReadingFontSize = 'sm' | 'base' | 'lg' | 'xl';
export type ReadingLineWidth = 'narrow' | 'normal' | 'wide';

export type UserAccountType = 'admin' | 'writer' | 'reader';

export type TransactionStatus = 'pending_verification' | 'verified' | 'rejected';

export interface PaymentTransaction {
  id: string;
  userId?: string;
  userName: string;
  userEmail: string;
  userHandle: string;
  plan: 'monthly' | 'yearly';
  amount: number;
  formattedAmount: string;
  paymentMethod: string;
  paymentReference: string;
  senderAccountName?: string;
  senderBankOrWallet?: string;
  paymentProofUrl?: string;
  notes?: string;
  status: TransactionStatus;
  createdAt: string;
  verifiedAt?: string;
  verifiedBy?: string;
  rejectionReason?: string;
}

export interface BankAccountItem {
  id: string;
  bankName: string;
  bankCode: string;
  accountNumber: string;
  accountHolder: string;
  branch?: string;
  logoColor?: string;
  isActive: boolean;
}

export interface QRISConfig {
  merchantName: string;
  nmid: string;
  qrisPayload?: string;
  imageUrl?: string;
  acquirerName: string;
  city: string;
  postalCode: string;
  notes: string;
  isActive: boolean;
}

export interface ProductionGatewayConfig {
  provider: 'midtrans' | 'xendit' | 'stripe' | 'doku' | 'manual';
  environment: 'production' | 'sandbox';
  merchantId?: string;
  clientKey?: string;
  serverKey?: string;
  webhookUrl?: string;
  isActive: boolean;
  notes?: string;
}

export interface CardGatewayConfig {
  gatewayName: string;
  merchantId: string;
  supportedNetworks: string[];
  is3DSecureEnabled: boolean;
  notes: string;
  isActive: boolean;
  productionConfig?: ProductionGatewayConfig;
}

export interface EWalletConfig {
  providerName: string;
  phoneNumber: string;
  accountHolder: string;
  isActive: boolean;
}

export interface AdminPaymentConfig {
  qris: QRISConfig;
  bankAccounts: BankAccountItem[];
  cardGateway: CardGatewayConfig;
  eWallets: EWalletConfig[];
  productionGateway: ProductionGatewayConfig;
  updatedAt: string;
  updatedBy: string;
}

export interface WriterSubscription {
  status: 'active' | 'inactive' | 'expired' | 'pending_verification';
  plan: 'monthly_writer' | 'yearly_writer';
  priceFormatted: string;
  monthlyFee: number;
  startDate: string;
  expiresAt: string;
  autoRenew: boolean;
  paymentMethod?: string;
  paymentReference?: string;
  transactionId?: string;
}

export interface UserProfile {
  id?: string;
  name: string;
  role: string;
  accountType: UserAccountType;
  email?: string;
  avatar: string;
  handle?: string;
  bio?: string;
  isVerified?: boolean;
  location?: string;
  followerCount?: number;
  followingCount?: number;
  subscription?: WriterSubscription;
  pendingSubscription?: PaymentTransaction;
}

export interface ReadingSettings {
  theme: ReadingTheme;
  font: ReadingFont;
  fontSize: ReadingFontSize;
  lineWidth: ReadingLineWidth;
  autoScrollSpeed?: number;
}

export interface CategoryInfo {
  id: string;
  name: string;
  icon: string;
  color: string;
  description: string;
}

export type ViewMode = 
  | 'feed' 
  | 'read' 
  | 'write' 
  | 'profile' 
  | 'bookmark' 
  | 'author' 
  | 'menu' 
  | 'category' 
  | 'edit-profile'
  | 'all-stories'
  | 'drafts'
  | 'pinned'
  | 'saved'
  | 'login'
  | 'register'
  | 'writer-subscription'
  | 'admin';

export type SortOption = 'trending' | 'latest' | 'popular' | 'short_reads' | 'deep_dives';
