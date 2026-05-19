import './App.css';
import Header from './components/Header';
import Footer from './components/Footer';

const App = () => {
  return (
    <div className="bg-dark text-white" style={{ scrollBehavior: 'smooth' }}>
      <Header />

      {/* Hero Carousel */}
      <div id="carouselExampleCaptions" className="carousel slide carousel-fade" data-bs-ride="carousel">
        <div className="carousel-indicators">
          <button type="button" data-bs-target="#carouselExampleCaptions" data-bs-slide-to="0" className="active" aria-current="true" aria-label="Slide 1"></button>
          <button type="button" data-bs-target="#carouselExampleCaptions" data-bs-slide-to="1" aria-label="Slide 2"></button>
          <button type="button" data-bs-target="#carouselExampleCaptions" data-bs-slide-to="2" aria-label="Slide 3"></button>
        </div>

        <div className="carousel-inner" style={{ height: '100vh' }}>
          {[
            { img: 'building01.jpg', title: 'Elegant Downtown Residence', desc: 'Your dream home awaits in the city’s heart.' },
            { img: 'building02.jpg', title: 'Luxury Suburban Villa', desc: 'A peaceful retreat with spacious living.' },
            { img: 'building03.jpg', title: 'Coastal Retreat', desc: 'Wake up to the sound of waves.' }
          ].map((item, idx) => (
            <div key={idx} className={`carousel-item ${idx === 0 ? 'active' : ''}`}>
              <img
                src={`${process.env.PUBLIC_URL}/Images/${item.img}`}
                className="d-block w-100 h-100 object-fit-cover animated fadeIn"
                alt={item.title}
                onError={(e) => { e.target.style.display = 'none'; console.log(`Image ${idx + 1} failed to load`); }}
              />
              <div className="carousel-caption d-none d-md-block">
                <h1 className="display-3 text-gold animated slideInDown">{item.title}</h1>
                <p className="lead text-white animated fadeInUp">{item.desc}</p>
                <a href="#contact" className="btn btn-gold btn-lg mt-4 animated bounceIn">Discover Your Home</a>
              </div>
            </div>
          ))}
        </div>

        <button className="carousel-control-prev" type="button" data-bs-target="#carouselExampleCaptions" data-bs-slide="prev">
          <span className="carousel-control-prev-icon" aria-hidden="true"></span>
          <span className="visually-hidden">Previous</span>
        </button>
        <button className="carousel-control-next" type="button" data-bs-target="#carouselExampleCaptions" data-bs-slide="next">
          <span className="carousel-control-next-icon" aria-hidden="true"></span>
          <span className="visually-hidden">Next</span>
        </button>
      </div>

      {/* About Section */}
      <section id="about" className="about-section container py-6">
        <div className="row align-items-center">
          <div className="col-md-6 order-md-2">
            <div
              className="about-image bg-light rounded-lg shadow-soft"
              style={{
                height: '350px',
                backgroundImage: `url(${process.env.PUBLIC_URL}/Images/building01.jpg)`,
                backgroundSize: 'cover',
                backgroundPosition: 'center'
              }}
            ></div>
          </div>
          <div className="col-md-6 order-md-1">
            <h2 className="text-gold display-5 mb-4">Welcome to Your Journey</h2>
            <p className="text-white lead">
              At Elite Properties, we’re more than just a real estate agency—we’re your partners in finding a home that feels like you. With a passion for modern design and personalized service, we’re here to guide you, whether you’re buying, selling, or investing.
            </p>
            <a href="#contact" className="btn btn-gold mt-4">Let’s Connect</a>
          </div>
        </div>
      </section>

      {/* Featured Listings */}
        <h2 className="text-gold text-center display-5 mb-5">Our Handpicked Gems</h2>
      <section className="featured-section container py-6">
        <div className="row">
          {[
            { img: 'building01.jpg', title: 'City View Apartment', details: '2 Bed | 2 Bath | $450,000' },
            { img: 'building02.jpg', title: 'Modern Suburban Home', details: '4 Bed | 3 Bath | $800,000' },
            { img: 'building03.jpg', title: 'Beachside Villa', details: '3 Bed | 2 Bath | $1,200,000' }
          ].map((item, idx) => (
            <div key={idx} className="col-md-4 mb-5">
              <div className="card h-100 border-0 bg-dark shadow-hover">
                <img
                  src={`${process.env.PUBLIC_URL}/Images/${item.img}`}
                  className="card-img-top"
                  alt={item.title}
                  style={{ height: '300px', objectFit: 'cover' }}
                />
                <div className="card-body text-center">
                  <h5 className="card-title text-gold">{item.title}</h5>
                  <p className="card-text text-white">{item.details}</p>
                  <a href="#contact" className="btn btn-gold btn-sm">Explore This Gem</a>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>



      <Footer />
    </div>
  );
};

export default App;
