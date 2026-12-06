import { supabase } from './supabase'

function throwOnError(error) {
  if (error) throw error
}

export async function loadLibrary(userId) {
  const queries = await Promise.all([
    supabase.from('profiles').select('id, display_name, role'),
    supabase.from('novels').select('id, title, url, author, genre, platform, status, cover, submitted_by, state, created_at').order('created_at', { ascending: false }),
    ...(userId ? [
      supabase.from('reading_lists').select('user_id, novel_id, status'),
      supabase.from('collections').select('id, user_id, name'),
      supabase.from('collection_novels').select('collection_id, novel_id'),
      supabase.from('reports').select('id, novel_id, type, reporter_id'),
    ] : []),
  ])
  queries.forEach(({ error }) => throwOnError(error))

  const [profiles, novels, readingLists = [], collections = [], collectionNovels = [], reports = []] = queries.map(({ data }) => data)
  const listByUser = {}
  readingLists.forEach(({ user_id, novel_id, status }) => {
    listByUser[user_id] ||= {}
    listByUser[user_id][novel_id] = status
  })
  const novelIdsByCollection = {}
  collectionNovels.forEach(({ collection_id, novel_id }) => {
    novelIdsByCollection[collection_id] ||= []
    novelIdsByCollection[collection_id].push(novel_id)
  })
  const collectionsByUser = {}
  collections.forEach(({ id, user_id, name }) => {
    collectionsByUser[user_id] ||= []
    collectionsByUser[user_id].push({ id, name, ids: novelIdsByCollection[id] || [] })
  })

  return {
    users: profiles.map(profile => ({ id: profile.id, name: profile.display_name, role: profile.role })),
    novels: novels.map(novel => ({
      id: novel.id,
      title: novel.title,
      url: novel.url,
      author: novel.author,
      genre: novel.genre,
      platform: novel.platform,
      status: novel.status,
      cover: novel.cover || '',
      by: novel.submitted_by,
      state: novel.state,
      at: Date.parse(novel.created_at),
    })),
    lists: listByUser,
    cols: collectionsByUser,
    reports: reports.map(report => ({ id: report.id, nid: report.novel_id, type: report.type, by: report.reporter_id })),
  }
}

export async function setReadingStatus(userId, novelId, status) {
  if (!status) {
    const { error } = await supabase.from('reading_lists').delete().eq('user_id', userId).eq('novel_id', novelId)
    throwOnError(error)
    return
  }
  const { error } = await supabase.from('reading_lists').upsert(
    { user_id: userId, novel_id: novelId, status },
    { onConflict: 'user_id,novel_id' },
  )
  throwOnError(error)
}

export async function addNovelToCollection(collectionId, novelId) {
  const { error } = await supabase.from('collection_novels').upsert(
    { collection_id: collectionId, novel_id: novelId },
    { onConflict: 'collection_id,novel_id', ignoreDuplicates: true },
  )
  throwOnError(error)
}

export async function createCollection(userId, name) {
  const { error } = await supabase.from('collections').insert({ user_id: userId, name })
  throwOnError(error)
}

export async function submitNovel(novel, userId, isAdmin) {
  const { error } = await supabase.from('novels').insert({
    title: novel.title,
    url: novel.url,
    author: novel.author,
    genre: novel.genre,
    platform: novel.platform,
    status: novel.status,
    cover: novel.cover || null,
    submitted_by: userId,
    state: isAdmin ? 'approved' : 'pending',
  })
  throwOnError(error)
}

export async function createReport(novelId, userId, type) {
  const { error } = await supabase.from('reports').insert({
    novel_id: novelId,
    reporter_id: userId,
    type,
  })
  throwOnError(error)
}

export async function moderateNovel(novelId, state) {
  const query = supabase.from('novels')
  const { error } = state
    ? await query.update({ state }).eq('id', novelId)
    : await query.delete().eq('id', novelId)
  throwOnError(error)
}

export async function removeReport(reportId) {
  const { error } = await supabase.from('reports').delete().eq('id', reportId)
  throwOnError(error)
}
