import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { ALIEN, ALIEN_DETAIL } from '@/test/fixtures';
import { MovieCard } from './MovieCard';
import { Providers } from './Providers';
import { Ratings } from './Ratings';

describe('MovieCard', () => {
  it('shows poster, year and rating and links to the movie', () => {
    render(<MovieCard movie={ALIEN} listId="list-1" />, { wrapper: MemoryRouter });

    expect(screen.getByRole('link', { name: 'Alien' })).toHaveAttribute(
      'href',
      '/movies/348?list=list-1',
    );
    expect(screen.getByText('1979')).toBeInTheDocument();
    expect(screen.getByRole('article')).toHaveTextContent('TMDB rating 8.2 out of 10');
    expect(document.querySelector('img')).toHaveAttribute('alt', '');
  });

  it('copes with missing poster, year and rating', () => {
    render(<MovieCard movie={{ ...ALIEN, posterUrl: null, year: null, tmdbRating: null }} />, {
      wrapper: MemoryRouter,
    });

    expect(screen.getByRole('link', { name: 'Alien' })).toHaveAttribute('href', '/movies/348');
    expect(screen.getByText('Year unknown')).toBeInTheDocument();
    expect(screen.getByText('No TMDB rating')).toBeInTheDocument();
    expect(document.querySelector('img')).toBeNull();
    const art = document.querySelector('[data-tone]');
    expect(art).toHaveAttribute('aria-hidden', 'true');
    expect(art).toHaveTextContent('A');
  });
});

describe('Ratings', () => {
  it('lists every rating source with its value', () => {
    render(<Ratings ratings={ALIEN_DETAIL.ratings} />);
    expect(screen.getByText('Rotten Tomatoes').nextElementSibling).toHaveTextContent('93%');
  });

  it('says when there are none', () => {
    render(<Ratings ratings={[]} />);
    expect(screen.getByText('No ratings yet.')).toBeInTheDocument();
  });
});

describe('Providers', () => {
  it('groups providers by stream, rent and buy with the TMDB link and credit', () => {
    render(
      <Providers
        providers={[ALIEN_DETAIL.providers[0]!, ALIEN_DETAIL.providers[2]!]}
        link={ALIEN_DETAIL.providersLink}
        region="ES"
      />,
    );

    const stream = screen.getByRole('region', { name: 'Stream' });
    expect(within(stream).getByRole('listitem')).toHaveTextContent('Disney Plus');
    expect(screen.queryByRole('region', { name: 'Rent' })).not.toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Buy' })).toHaveTextContent('Google Play Movies');
    expect(
      screen.getByRole('link', { name: 'See every option on TMDB (opens in a new tab)' }),
    ).toHaveAttribute('href', ALIEN_DETAIL.providersLink);
    expect(screen.getByText(/not endorsed or certified by TMDB/)).toBeInTheDocument();
  });

  it('says when the movie is not available in the region', () => {
    render(<Providers providers={[]} link={null} region="ES" />);
    expect(
      screen.getByText('Not available to stream, rent or buy in ES right now.'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });
});
