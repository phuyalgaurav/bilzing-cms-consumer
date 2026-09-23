"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { SafeCmsImage } from "@/components/safe-cms-image";

export type SchoolCommunityImage = {
  id: string;
  src: string;
  alt: string;
  caption: string;
  credit: string;
  sizes: string;
  objectPosition: string;
  dominantColor: string;
};

export type SchoolStaffPerson = {
  id: string;
  name: string;
  role: string;
  department: string;
  bio: string;
  credentials: string[];
  href: string;
  portrait?: SchoolCommunityImage;
};

export type SchoolStoryCard = {
  id: string;
  title: string;
  href: string;
  dateTime: string;
  dateLabel: string;
  category: string;
  tags: string[];
  summary: string;
  image?: SchoolCommunityImage;
};

export type SchoolGalleryCard = {
  id: string;
  title: string;
  href: string;
  album: string;
  image: SchoolCommunityImage;
};

function initials(name: string) {
  return name.trim().split(/\s+/).filter(Boolean).slice(0, 2).map((part) => Array.from(part)[0]?.toLocaleUpperCase() ?? "").join("");
}

export function SchoolStaffDirectory({ people }: { people: SchoolStaffPerson[] }) {
  const [department, setDepartment] = useState("");
  const departments = useMemo(() => [...new Set(people.map((person) => person.department).filter(Boolean))].sort((a, b) => a.localeCompare(b)), [people]);
  const visible = department ? people.filter((person) => person.department === department) : people;

  if (!people.length) return <section className="school-content-empty" role="status"><p className="school-kicker">School staff</p><h2>No staff profiles are published yet</h2><p>Staff profiles will appear here when the school publishes them.</p></section>;

  return <section className="school-staff-directory" aria-label="School staff directory">
    {departments.length > 0 ? <div className="school-directory-controls">
      <label htmlFor="school-staff-department">Filter by department</label>
      <select id="school-staff-department" value={department} onChange={(event) => setDepartment(event.target.value)}>
        <option value="">All departments</option>
        {departments.map((item) => <option key={item} value={item}>{item}</option>)}
      </select>
    </div> : null}
    <p className="school-directory-count" role="status" aria-live="polite">{visible.length} {visible.length === 1 ? "profile" : "profiles"}</p>
    {visible.length ? <ol className="school-staff-list">{visible.map((person, index) => <li key={person.id}>
      <span className="school-staff-number" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
      {person.portrait ? <SafeCmsImage src={person.portrait.src} alt={person.portrait.alt} sizes={person.portrait.sizes} objectPosition={person.portrait.objectPosition} mediaId={person.portrait.id} placeholderColor={person.portrait.dominantColor} className="school-staff-portrait" placeholderClassName="school-staff-portrait school-image-placeholder" /> : <span className="school-staff-initials" aria-hidden="true">{initials(person.name)}</span>}
      <div className="school-staff-copy">
        <div className="school-staff-heading"><div><p className="school-staff-role">{person.role || "School staff"}{person.department ? <span> · {person.department}</span> : null}</p><h2>{person.name}</h2></div>{person.href ? <Link className="school-staff-link" href={person.href}>Profile <span aria-hidden="true">↗</span></Link> : null}</div>
        {person.bio ? <p className="school-staff-bio">{person.bio}</p> : null}
        {person.credentials.length ? <ul className="school-staff-credentials" aria-label={`${person.name} credentials`}>{person.credentials.map((credential, credentialIndex) => <li key={`${credential}-${credentialIndex}`}>{credential}</li>)}</ul> : null}
      </div>
    </li>)}</ol> : <p className="school-content-empty-inline" role="status">No staff profiles are listed in this department.</p>}
  </section>;
}

export function SchoolNewsArchive({ stories, heading, description, embedded = false }: { stories: SchoolStoryCard[]; heading: string; description: string; embedded?: boolean }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const categories = useMemo(() => [...new Set(stories.flatMap((story) => [story.category, ...story.tags]).filter(Boolean))].sort((a, b) => a.localeCompare(b)), [stories]);
  const visible = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase();
    return stories.filter((story) => {
      const matchesCategory = !category || story.category === category || story.tags.includes(category);
      const matchesQuery = !normalizedQuery || [story.title, story.summary, story.category, ...story.tags].join(" ").toLocaleLowerCase().includes(normalizedQuery);
      return matchesCategory && matchesQuery;
    });
  }, [category, query, stories]);

  return <section className={`school-news-archive ${embedded ? "is-embedded" : ""}`.trim()} aria-label={heading}>
    {embedded ? <header className="school-news-heading"><p className="school-kicker">School stories</p><h2>{heading}</h2>{description ? <p>{description}</p> : null}</header> : null}
    {stories.length ? <div className="school-news-tools">
      <label className="school-news-search">Search stories<input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Title or topic" /></label>
      {categories.length > 1 ? <label className="school-news-category">Filter by topic<select value={category} onChange={(event) => setCategory(event.target.value)}><option value="">All topics</option>{categories.map((item) => <option key={item} value={item}>{item}</option>)}</select></label> : null}
      {query || category ? <button className="school-news-reset" type="button" onClick={() => { setQuery(""); setCategory(""); }}>Clear filters</button> : null}
    </div> : null}
    {stories.length ? <p className="school-news-count" role="status" aria-live="polite">Showing {visible.length} of {stories.length} {stories.length === 1 ? "story" : "stories"}</p> : null}
    {visible.length ? <ol className="school-news-list">{visible.map((story, index) => <li key={story.id}>
      <span className="school-news-index" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
      {story.image ? <SafeCmsImage src={story.image.src} alt={story.image.alt} sizes={story.image.sizes} priority={index === 0} objectPosition={story.image.objectPosition} mediaId={story.image.id} placeholderColor={story.image.dominantColor} className="school-news-image" placeholderClassName="school-news-image school-image-placeholder" /> : <span className="school-news-image-placeholder" aria-hidden="true">EV</span>}
      <article className="school-news-copy">
        <div className="school-news-meta">{story.category ? <span>{story.category}</span> : null}{story.dateTime && story.dateLabel ? <time dateTime={story.dateTime}>{story.dateLabel}</time> : null}</div>
        <h2><Link href={story.href}>{story.title}</Link></h2>
        {story.summary ? <p>{story.summary}</p> : null}
        {story.tags.length ? <ul className="school-news-tags" aria-label="Topics">{story.tags.slice(0, 3).map((tag) => <li key={tag}>{tag}</li>)}</ul> : null}
        <Link className="school-news-read" href={story.href}>Read story <span aria-hidden="true">↗</span></Link>
      </article>
    </li>)}</ol> : <div className="school-content-empty" role="status"><p className="school-kicker">School stories</p><h2>{stories.length ? "No stories match these filters" : "No current stories are published"}</h2><p>{stories.length ? "Try another topic or a shorter search." : "School news and event updates will appear here when published."}</p>{stories.length ? <button className="school-news-reset" type="button" onClick={() => { setQuery(""); setCategory(""); }}>Clear filters</button> : null}</div>}
  </section>;
}

export function SchoolGallery({ images, heading, description, embedded = false }: { images: SchoolGalleryCard[]; heading: string; description: string; embedded?: boolean }) {
  const [album, setAlbum] = useState("");
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const albums = useMemo(() => [...new Set(images.map((image) => image.album).filter(Boolean))].sort((a, b) => a.localeCompare(b)), [images]);
  const visible = album ? images.filter((image) => image.album === album) : images;
  const active = activeIndex === null ? null : visible[activeIndex] ?? null;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (active && !dialog.open) dialog.showModal();
    if (!active && dialog.open) dialog.close();
  }, [active]);

  const move = (direction: number) => {
    if (!visible.length || activeIndex === null) return;
    setActiveIndex((activeIndex + direction + visible.length) % visible.length);
  };
  const openImage = (index: number) => setActiveIndex(index);
  const closeImage = () => setActiveIndex(null);

  return <section className="school-gallery-archive" aria-label={heading}>
    {embedded ? <header className="school-gallery-heading"><p className="school-kicker">Campus and community</p><h2>{heading}</h2>{description ? <p>{description}</p> : null}</header> : null}
    {albums.length > 1 ? <div className="school-gallery-tools"><label htmlFor="school-gallery-album">Browse album</label><select id="school-gallery-album" value={album} onChange={(event) => { setAlbum(event.target.value); closeImage(); }}><option value="">All images</option>{albums.map((item) => <option key={item} value={item}>{item}</option>)}</select></div> : null}
    {visible.length ? <p className="school-gallery-count" role="status" aria-live="polite">{visible.length} {visible.length === 1 ? "image" : "images"}{album ? ` · ${album}` : " in the school gallery"}</p> : null}
    {visible.length ? <ol className="school-gallery-archive-grid">{visible.map((item, index) => <li key={item.id}>
      <button className="school-gallery-trigger" type="button" onClick={() => openImage(index)} aria-label={`Enlarge image: ${item.title}`}>
        <SafeCmsImage src={item.image.src} alt={item.image.alt} sizes={item.image.sizes} priority={index === 0} objectPosition={item.image.objectPosition} mediaId={item.image.id} placeholderColor={item.image.dominantColor} className="school-gallery-thumb" placeholderClassName="school-gallery-thumb school-image-placeholder" />
        <span className="school-gallery-expand" aria-hidden="true">View image ↗</span>
      </button>
      <div className="school-gallery-caption"><p>{item.album || "School life"}</p><h3>{item.title}</h3>{item.image.caption ? <p>{item.image.caption}</p> : null}{item.image.credit ? <p className="school-gallery-credit">{item.image.credit}</p> : null}{item.href ? <Link href={item.href}>Image details</Link> : null}</div>
    </li>)}</ol> : <div className="school-content-empty" role="status"><p className="school-kicker">School gallery</p><h2>{album ? "No images in this album" : "No gallery images are published yet"}</h2><p>{album ? "Choose another album to continue browsing." : "Campus and student-life photographs will appear here when published."}</p></div>}
    <dialog ref={dialogRef} className="school-gallery-dialog" aria-label="School gallery image viewer" onClose={closeImage} onKeyDown={(event) => { if (event.key === "ArrowLeft") { event.preventDefault(); move(-1); } else if (event.key === "ArrowRight") { event.preventDefault(); move(1); } }} onClick={(event) => { if (event.target === event.currentTarget) closeImage(); }}>
      {active ? <div className="school-gallery-dialog-content">
        <div className="school-gallery-dialog-top"><p>{activeIndex !== null ? `${activeIndex + 1} of ${visible.length}` : ""}</p><button type="button" onClick={closeImage} autoFocus aria-label="Close image viewer">Close <span aria-hidden="true">×</span></button></div>
        <figure><SafeCmsImage src={active.image.src} alt={active.image.alt} sizes="100vw" objectPosition={active.image.objectPosition} mediaId={active.image.id} placeholderColor={active.image.dominantColor} className="school-gallery-lightbox-image" placeholderClassName="school-gallery-lightbox-image school-image-placeholder" /><figcaption><strong>{active.title}</strong>{active.image.caption ? <span>{active.image.caption}</span> : null}{active.image.credit ? <small>{active.image.credit}</small> : null}</figcaption></figure>
        {visible.length > 1 ? <div className="school-gallery-dialog-navigation"><button type="button" onClick={() => move(-1)} aria-label="Previous image">← <span>Previous</span></button><button type="button" onClick={() => move(1)} aria-label="Next image"><span>Next</span> →</button></div> : null}
      </div> : null}
    </dialog>
  </section>;
}
