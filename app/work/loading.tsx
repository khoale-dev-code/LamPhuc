import './project-transition.css';
export default function LoadingProjects() {
  return <main id="main" className="fp-route-loading fp-route-index" aria-busy="true">
    <div role="status" className="fp-route-status"><span>Loading projects</span><i aria-hidden="true" /></div>
  </main>;
}
