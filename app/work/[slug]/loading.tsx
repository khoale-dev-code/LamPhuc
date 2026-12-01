import '../project-transition.css';
export default function LoadingProject() {
  return <main id="main" className="mh-horizontal-detail fp-route-loading fp-route-detail" data-lenis-prevent="" aria-busy="true">
    <div role="status" className="fp-route-status"><span>Loading project</span><i aria-hidden="true" /></div>
  </main>;
}
