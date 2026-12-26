import HeroSection from '../components/home/HeroSection';
import TravelSearchBar from '../components/home/TravelSearchBar';
import FeaturedDestinations from '../components/home/FeaturedDestinations';
import DiscoverSection from '../components/home/DiscoverSection';
import FlightsIntroSection from '../components/home/FlightsIntroSection';
import CommunityIntroSection from '../components/home/CommunityIntroSection';

export default function HomePage() {
  return (
    <>
      <HeroSection />
      <TravelSearchBar />
      <FeaturedDestinations />
      <DiscoverSection />
      <FlightsIntroSection />
      <CommunityIntroSection />
    </>
  );
}
