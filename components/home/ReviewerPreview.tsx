import "./styles/reviewer-preview.css";

// a sample of what a finished reviewer looks like, built in html so it stays sharp and light (ark, 2026-12-13)
export default function ReviewerPreview() {
  return (
    <figure className="preview" aria-label="Example of a finished reviewer">
      <div className="preview-lesson" aria-hidden="true">
        <span className="preview-line" />
        <span className="preview-line" />
        <span className="preview-line short" />
        <span className="preview-line" />
        <span className="preview-line short" />
      </div>

      <div className="preview-card">
        <p className="preview-kicker">Reviewer · Lesson 4</p>
        <p className="preview-heading">Cell Division</p>

        <table className="preview-table">
          <thead>
            <tr>
              <th>Phase</th>
              <th>What happens</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Prophase</td>
              <td>Chromosomes condense</td>
            </tr>
            <tr>
              <td>Metaphase</td>
              <td>They line up in the middle</td>
            </tr>
            <tr>
              <td>Anaphase</td>
              <td>Sister chromatids pull apart</td>
            </tr>
          </tbody>
        </table>

        <p className="preview-flag">
          <strong>Watch out:</strong> mitosis makes 2 identical cells; meiosis makes 4 different ones.
        </p>

        <p className="preview-qa">
          <strong>Q.</strong> How many chromosomes does a human gamete have? <span>23</span>
        </p>
      </div>
      <figcaption className="preview-caption">An example reviewer made from a 12-page lesson</figcaption>
    </figure>
  );
}
