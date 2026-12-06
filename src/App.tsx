import React from 'react';
import { BlogProvider, useBlog } from './context/BlogContext';
import { Header } from './components/Header';
import { FeedView } from './components/FeedView';
import { ArticleView } from './components/ArticleView';
import { ArticleNotFound } from './components/ArticleNotFound';
import { ArticleEditor } from './components/ArticleEditor';
import { ProfileView } from './components/ProfileView';
import { EditProfileView } from './components/EditProfileView';
import { BookmarkView } from './components/BookmarkView';
import { AuthorProfileView } from './components/AuthorProfileView';
import { MenuView } from './components/MenuView';
import { CategoryPage } from './components/CategoryPage';
import { ContentManagementPage } from './components/ContentManagementPage';
import { LoginView } from './components/LoginView';
import { RegisterView } from './components/RegisterView';
import { WriterSubscriptionModal } from './components/WriterSubscriptionModal';
import { AdminPaymentSettingsModal } from './components/AdminPaymentSettingsModal';
import { AdminPage } from './components/AdminPage';
import { ToastContainer } from './components/ToastContainer';
import { AnimatePresence, motion } from 'motion/react';

const MainContent: React.FC = () => {
  const { 
    activeView, 
    currentArticle, 
    notFoundArticleId, 
    selectedAuthor, 
    navigateToFeed, 
    readingSettings,
    isWriterModalOpen,
    writerModalReason,
    closeWriterSubscription,
    isAdminPaymentModalOpen,
    closeAdminPaymentModal,
    authReady,
    userProfile
  } = useBlog();

  const isDarkMode = readingSettings.theme === 'dark';
  const isAuthenticated = Boolean(userProfile.id);

  // Wait for the stored InsForge session to rehydrate before deciding which
  // screen to show, so signed-in readers never see a login flash on reload.
  if (!authReady) {
    return (
      <div className={`min-h-screen flex items-center justify-center font-sans ${
        isDarkMode ? 'bg-[#121214] text-[#F4F4F6]' : 'bg-[#F8F9FA] text-stone-900'
      }`}>
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-stone-300 border-t-[#FF7A00]" />
          <p className="text-sm opacity-70">Memuat…</p>
        </div>
      </div>
    );
  }

  // The app is login-gated: without an InsForge session only the auth screens
  // are reachable. Registration opens on /register, everything else on login.
  if (!isAuthenticated) {
    return (
      <div className={`min-h-screen flex flex-col font-sans transition-colors duration-200 ${
        isDarkMode ? 'bg-[#121214] text-[#F4F4F6]' : 'bg-[#F8F9FA] text-stone-900'
      }`}>
        {activeView === 'register' ? <RegisterView /> : <LoginView />}
        <ToastContainer />
      </div>
    );
  }

  const isCleanCategoryStyle = 
    activeView === 'read' || 
    activeView === 'write' || 
    activeView === 'category' || 
    activeView === 'all-stories' || 
    activeView === 'drafts' || 
    activeView === 'pinned' || 
    activeView === 'saved' ||
    activeView === 'login' ||
    activeView === 'register' ||
    activeView === 'admin';

  return (
    <div className={`min-h-screen flex flex-col font-sans transition-colors duration-200 ${
      isDarkMode 
        ? 'bg-[#121214] text-[#F4F4F6] selection:bg-[#FF7A00] selection:text-white' 
        : 'bg-[#F8F9FA] text-stone-900 selection:bg-amber-200 selection:text-amber-900'
    }`}>
      
      {/* Global Header with KuyMase Navbar & Bottom Navigation (Hidden in read/write/category/content management) */}
      {!isCleanCategoryStyle && <Header />}

      {/* Dynamic View Routing with Smooth Fade Transitions */}
      <main className="flex-1 w-full">
        <AnimatePresence mode="wait">
          {activeView === 'feed' && (
            <motion.div
              key="feed"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
            >
              <FeedView />
            </motion.div>
          )}

          {activeView === 'read' && (
            <motion.div
              key={currentArticle ? `read-${currentArticle.id}` : `read-not-found-${notFoundArticleId || 'empty'}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
            >
              {currentArticle ? (
                <ArticleView article={currentArticle} />
              ) : (
                <ArticleNotFound requestedId={notFoundArticleId} />
              )}
            </motion.div>
          )}

          {activeView === 'write' && (
            <motion.div
              key="write"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
            >
              <ArticleEditor />
            </motion.div>
          )}

          {activeView === 'profile' && (
            <motion.div
              key="profile"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
            >
              <ProfileView />
            </motion.div>
          )}

          {activeView === 'edit-profile' && (
            <motion.div
              key="edit-profile"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
            >
              <EditProfileView />
            </motion.div>
          )}

          {activeView === 'bookmark' && (
            <motion.div
              key="bookmark"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
            >
              <BookmarkView />
            </motion.div>
          )}

          {activeView === 'author' && selectedAuthor && (
            <motion.div
              key={`author-${selectedAuthor.id}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
            >
              <AuthorProfileView author={selectedAuthor} />
            </motion.div>
          )}

          {activeView === 'menu' && (
            <motion.div
              key="menu"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="bg-[#131313]"
            >
              <MenuView />
            </motion.div>
          )}

          {activeView === 'category' && (
            <motion.div
              key="category"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
            >
              <CategoryPage />
            </motion.div>
          )}

          {activeView === 'all-stories' && (
            <motion.div
              key="all-stories"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
            >
              <ContentManagementPage pageType="all-stories" />
            </motion.div>
          )}

          {activeView === 'drafts' && (
            <motion.div
              key="drafts"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
            >
              <ContentManagementPage pageType="drafts" />
            </motion.div>
          )}

          {activeView === 'pinned' && (
            <motion.div
              key="pinned"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
            >
              <ContentManagementPage pageType="pinned" />
            </motion.div>
          )}

          {activeView === 'saved' && (
            <motion.div
              key="saved"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
            >
              <ContentManagementPage pageType="saved" />
            </motion.div>
          )}

          {activeView === 'admin' && (
            <motion.div
              key="admin"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
            >
              <AdminPage />
            </motion.div>
          )}

          {activeView === 'login' && (
            <motion.div
              key="login"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
            >
              <LoginView />
            </motion.div>
          )}

          {activeView === 'register' && (
            <motion.div
              key="register"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
            >
              <RegisterView />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Global Writer Registration & Monthly Subscription Modal */}
      <WriterSubscriptionModal
        isOpen={isWriterModalOpen}
        onClose={closeWriterSubscription}
        initialReason={writerModalReason}
      />

      {/* Admin Payment Configuration Modal */}
      <AdminPaymentSettingsModal
        isOpen={isAdminPaymentModalOpen}
        onClose={closeAdminPaymentModal}
      />

      {/* Floating Notifications Toast Container */}
      <ToastContainer />

    </div>
  );
};

export default function App() {
  return (
    <BlogProvider>
      <MainContent />
    </BlogProvider>
  );
}
