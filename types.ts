export interface Article {
  newspaperName?: string; // Newspaper name for this specific article
  publishedDate?: string; // Date of the specific article (YYYY.MM.DD)
  headline: string;
  subhead?: string;
  reporter?: string;
  email?: string;
  content: string[]; // Array of paragraphs
  imageDescription?: string; // AI description of the image if present
  pageIndex?: number; // The index of the image in the input array where this article is found
  photoBoundingBox?: number[]; // [ymin, xmin, ymax, xmax] scaled 0-1000
}

export interface NewspaperContent {
  mainDate: string; // Representative date
  articles: Article[];
}

export interface ProcessingState {
  status: 'idle' | 'converting_pdf' | 'analyzing_content' | 'complete' | 'error';
  message: string;
  progress?: number;
}