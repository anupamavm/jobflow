function App() {
  return (
    <main className="app">
      <header className="header">
        <div>
          <h1>JobFlow</h1>
          <p>Track your job applications</p>
        </div>
      </header>

      <section className="empty-state">
        <div className="empty-icon">💼</div>

        <h2>No jobs tracked yet</h2>

        <p>
          Open a job posting and save it to start tracking your applications.
        </p>
      </section>
    </main>
  );
}

export default App;
