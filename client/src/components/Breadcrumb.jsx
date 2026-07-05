import React from 'react';

export function Breadcrumb({ path, go, topic }) {
  return (
    <div className="breadcrumb">
      <a onClick={() => go({ name: 'browse', path: {} })}>Home</a>
      {path.year && <>&rsaquo; <a onClick={() => go({ name: 'browse', path: { year: path.year } })}>{path.year.label}</a></>}
      {path.semester && <>&rsaquo; <a onClick={() => go({ name: 'browse', path: { year: path.year, semester: path.semester } })}>{path.semester.label}</a></>}
      {path.course && <>&rsaquo; <a onClick={() => go({ name: 'browse', path })}>{path.course.name}</a></>}
      {topic && <>&rsaquo; <span>{topic.name}</span></>}
    </div>
  );
}
