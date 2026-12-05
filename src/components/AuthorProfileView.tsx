import React, { useState } from 'react';
import { Author } from '../types';
import { useBlog } from '../context/BlogContext';
import { ArticleCard } from './ArticleCard';
import { 
  ArrowLeft, 
  MapPin, 
  Calendar, 
  CheckCircle2, 
  Heart, 
  BookOpen, 
  Users,
  Share2
} from 'lucide-react';

interface AuthorProfileViewProps {
  author: Author;
}

export const AuthorProfileView: React.FC<AuthorProfileViewProps> = ({ author }) => {
  const { articles, navigateToFeed, showToast, toggleFollowAuthor, isFollowingAuthor } = useBlog();
  const isFollowing = isFollowingAuthor(author.name || author.handle);

  // Author's published articles
  const authorArticles = articles.filter(
    (a) => a.author.name.toLowerCase() === author.name.toLowerCase() || a.author.handle === author.handle
  );

  // Total claps for this author
  const totalAuthorClaps = authorArticles.reduce((acc, curr) => acc + (curr.claps || 0), 0);

  const handleToggleFollow = () => {
    toggleFollowAuthor(author.name || author.handle, author.name);
  };

  const handleShareProfile = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
      showToast('Author profile link copied', 'success');
    }
  };

  return (
    <div id="author-profile-container" className="bg-stone-50 pt-4 pb-20 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-10">
        
        {/* Back Navigation */}
        <button
          onClick={() => navigateToFeed()}
          id="author-back-btn"
          className="flex items-center gap-2 text-xs font-semibold text-stone-600 hover:text-stone-900 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Feed</span>
        </button>

        {/* Profile Card Banner */}
        <div className="bg-white rounded-3xl border border-stone-200 p-6 sm:p-10 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row items-center sm:items-start justify-between gap-6">
            
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 text-center sm:text-left">
              <img
                src={author.avatar}
                alt={author.name}
                className="w-24 h-24 sm:w-28 sm:h-28 rounded-full object-cover ring-4 ring-amber-600/20 shadow-md"
              />
              <div className="space-y-2">
                <div className="flex items-center justify-center sm:justify-start gap-2">
                  <h1 className="font-serif-reading text-2xl sm:text-3xl font-bold text-stone-900">
                    {author.name}
                  </h1>
                  {author.isVerified && (
                    <CheckCircle2 className="w-5 h-5 text-amber-600 fill-amber-100" />
                  )}
                </div>
                <p className="text-xs font-semibold text-stone-500">
                  {author.handle} • {author.role}
                </p>
                <p className="text-xs sm:text-sm text-stone-700 max-w-xl leading-relaxed">
                  {author.bio}
                </p>
                <div className="flex items-center justify-center sm:justify-start gap-4 text-xs text-stone-400 pt-1">
                  {author.location && (
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" />
                      {author.location}
                    </span>
                  )}
                  {author.joinedDate && (
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      Joined {author.joinedDate}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-3">
              <button
                onClick={handleShareProfile}
                className="p-2.5 rounded-full border border-stone-200 hover:bg-stone-50 text-stone-600 transition-colors"
                title="Share Author Profile"
              >
                <Share2 className="w-4 h-4" />
              </button>
              <button
                onClick={handleToggleFollow}
                id="author-main-follow-btn"
                className={`px-6 py-2.5 rounded-full text-xs font-bold transition-all shadow-xs ${
                  isFollowing
                    ? 'bg-stone-200 text-stone-800 hover:bg-stone-300'
                    : 'bg-stone-900 text-stone-50 hover:bg-stone-800'
                }`}
              >
                {isFollowing ? 'Following' : 'Follow Author'}
              </button>
            </div>

          </div>

          {/* Stats Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6 border-t border-stone-100">
            <div className="p-3 bg-stone-50 rounded-2xl text-center space-y-0.5">
              <div className="text-xs text-stone-400 font-medium">Stories</div>
              <div className="text-base font-bold text-stone-900">{authorArticles.length}</div>
            </div>
            <div className="p-3 bg-stone-50 rounded-2xl text-center space-y-0.5">
              <div className="text-xs text-stone-400 font-medium">Total Claps</div>
              <div className="text-base font-bold text-rose-600">{totalAuthorClaps}</div>
            </div>
            <div className="p-3 bg-stone-50 rounded-2xl text-center space-y-0.5">
              <div className="text-xs text-stone-400 font-medium">Followers</div>
              <div className="text-base font-bold text-stone-900">
                {((author.followerCount || 1200) + (isFollowing ? 1 : 0)).toLocaleString()}
              </div>
            </div>
            <div className="p-3 bg-stone-50 rounded-2xl text-center space-y-0.5">
              <div className="text-xs text-stone-400 font-medium">Following</div>
              <div className="text-base font-bold text-stone-900">
                {(author.followingCount || 240).toLocaleString()}
              </div>
            </div>
          </div>

        </div>

        {/* Author's Stories Feed */}
        <div className="space-y-6">
          <div className="flex items-center justify-between pb-3 border-b border-stone-200">
            <h2 className="font-serif-reading text-2xl font-bold text-stone-900">
              Published Stories by {author.name}
            </h2>
            <span className="text-xs text-stone-500 font-semibold">
              {authorArticles.length} {authorArticles.length === 1 ? 'article' : 'articles'}
            </span>
          </div>

          {authorArticles.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-2xl border border-stone-200 p-8">
              <BookOpen className="w-10 h-10 text-stone-300 mx-auto mb-2" />
              <p className="text-xs text-stone-500">No published articles yet.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {authorArticles.map((art) => (
                <ArticleCard key={art.id} article={art} variant="standard" />
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
};
