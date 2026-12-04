// Shapes mirror the Laravel API's actual JSON output (see api-spec research).
// Fields marked optional are either nullable in the DB or only present on
// certain endpoints (e.g. `youLiked` only appears on single-resource `show`).

// The real `File` model (hash, filename, mimetype, size...) — only returned
// as-is by genuine belongsToMany-to-File relations (currently just Post.files[]).
export interface FileAsset {
  hash: string
  filename: string
  mimetype: string
  size: number
  created_at: string
}

// Avatar/banner/attachment pivot rows (UserFile, BoardFile, DescFile, TestFile,
// QuestionFile...) only ever expose the raw hash column in JSON, never the
// full File metadata — build a display URL with `fileUrl(ref.file_hash, apiBase)`.
export interface FileHashRef {
  file_hash: string
}

export interface AuthorRef {
  id: number
  username: string
  avatar?: FileHashRef | null
}

export interface User {
  id: number
  name: string
  username: string
  email?: string // only present on /me and a few self-scoped endpoints
  avatar?: FileHashRef | null
  banner?: FileHashRef | null
  last_login?: string | null
  has_privileges?: boolean
  joined_on?: string
}

export interface UserProfile {
  user_id: number
  enrollment_year_id?: number | null
  birth_date?: string | null
  sex?: 'male' | 'female' | null
  biography?: string | null
}

export interface EnrollmentYear {
  id: number
  year: number
  is_default: boolean
}

export interface Board {
  id: number
  name: string
  description: string | null
  author_id: number | null
  author?: AuthorRef
  banner?: FileHashRef | null
  avatar?: FileHashRef | null
  posts_count: number
  subscribers_count: number
  created_at: string
}

export interface Post {
  id: number
  board_id: number
  author_id: number | null
  author?: AuthorRef
  board?: { id: number, name: string }
  title: string
  body: string | null
  files?: FileAsset[] // Post.files() is a real belongsToMany-to-File relation
  likes_count: number
  comments_count: number
  youLiked?: boolean
  created_at: string
}

export interface Comment {
  id: number
  post_id: number
  board_id: number
  author_id: number | null
  author?: AuthorRef
  parent_id: number | null
  body: string
  likes_count: number
  direct_children_count: number
  direct_children?: Comment[]
  deleted_at?: string | null
  created_at: string
}

export interface Desc {
  id: number
  name: string
  description: string | null
  author_id: number | null
  author?: AuthorRef
  banner?: FileHashRef | null
  avatar?: FileHashRef | null
  tests_count: number
  subscribers_count: number
  created_at: string
}

export type TestStatus = 'draft' | 'published' | 'pending'

export interface Test {
  id: number
  desc_id: number
  author_id: number | null
  author?: AuthorRef
  desc?: { id: number, name: string }
  title: string
  description: string | null
  status: TestStatus
  duration: number | null // seconds
  questions_count: number
  submissions_count: number
  likes_count: number
  comments_count: number
  youLiked?: boolean
  created_at: string
}

export const QUESTION_TYPE = {
  CODE: 1,
  MCQ: 2
} as const

export interface QuestionType {
  id: number
  name: string
}

export interface QuestionOption {
  id: number
  question_id: number
  body: string
  is_correct?: boolean // only visible to the test author
}

export interface DSASignature {
  id: number
  question_id: number
  signature: string
  arg_nums: number
}

export interface DSAArgument {
  id: number
  testcase_id: number
  arg_order: number
  body: string
}

export interface DSATestcase {
  id: number
  question_id: number
  expected_output: string
  arguments?: DSAArgument[]
}

export interface Question {
  id: number
  test_id: number
  question_type_id: number
  body: string
  point: number
  files?: FileHashRef[] // QuestionFile is a hasMany pivot, only exposes file_hash
  // question_type_id === CODE
  signature?: DSASignature
  testcases?: DSATestcase[] // only present for the test author
  // question_type_id === MCQ
  options?: QuestionOption[]
}

export interface TestComment {
  id: number
  test_id: number
  desc_id: number
  author_id: number | null
  author?: AuthorRef
  parent_id: number | null
  body: string
  likes_count: number
  direct_children_count: number
  direct_children?: TestComment[]
  youLiked?: boolean
  deleted_at?: string | null
  created_at: string
}

export interface TestAttempt {
  id: number
  user_id: number
  test_id: number
  started_at: string
}

export interface SubmissionResultEntry {
  correct?: boolean
  score?: number
  output?: string
  expected?: string
  error?: string | null
  [key: string]: unknown
}

export interface SubmitTestResponse {
  data: Record<string, SubmissionResultEntry>
  score: number
  num_correct_answers: number
}

export interface Announcement {
  id: number
  title: string
  body: string
  created_at: string
}

export interface PaginatedIndex<T> {
  data: T[]
}

export interface LaravelPaginator<T> {
  data: T[]
  current_page: number
  per_page: number
  last_page?: number
  total?: number
}
