import csv from '../../assets/file-type-icons/csv.png';
import document from '../../assets/file-type-icons/document.png';
import excel from '../../assets/file-type-icons/excel.png';
import html from '../../assets/file-type-icons/html.png';
import image from '../../assets/file-type-icons/image.png';
import markdown from '../../assets/file-type-icons/markdown.png';
import pdf from '../../assets/file-type-icons/pdf.png';
import ppt from '../../assets/file-type-icons/ppt.png';
import rar from '../../assets/file-type-icons/rar.png';
import txt from '../../assets/file-type-icons/txt.png';
import video from '../../assets/file-type-icons/video.png';
import word from '../../assets/file-type-icons/word.png';
import zip from '../../assets/file-type-icons/zip.png';

const icons = {
  csv, html, markdown, pdf, ppt, rar, txt, zip,
  htm: html, md: markdown,
  doc: word, docx: word,
  xls: excel, xlsx: excel,
  pptx: ppt,
  avif: image, bmp: image, gif: image, heic: image, jpeg: image,
  jpg: image, png: image, svg: image, webp: image,
  avi: video, mkv: video, mov: video, mp4: video, webm: video,
  '7z': zip, gz: zip, tar: zip,
};

export function fileExtension(filename) {
  return String(filename ?? '').match(/\.([a-z0-9]+)$/i)?.[1].toLowerCase() ?? '';
}

export function fileTypeIcon(filename) {
  const extension = fileExtension(filename);
  return Object.hasOwn(icons, extension) ? icons[extension] : document;
}
