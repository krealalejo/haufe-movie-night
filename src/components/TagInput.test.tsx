import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { TagInput } from './TagInput';

function Harness({ initial = [] }: { initial?: string[] }) {
  const [tags, setTags] = useState(initial);
  return (
    <form aria-label="tags form">
      <TagInput name="tags" label="Mood tags" tags={tags} onChange={setTags} />
    </form>
  );
}

const formTags = () =>
  new FormData(screen.getByRole('form', { name: 'tags form' }) as HTMLFormElement).getAll('tags');

describe('TagInput', () => {
  it('adds tags with Enter, comma or the button, lowercased and trimmed', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const input = screen.getByLabelText('Mood tags');

    await user.type(input, '  Thriller {Enter}');
    await user.type(input, 'light,');
    await user.type(input, 'rewatch');
    await user.click(screen.getByRole('button', { name: 'Add tag' }));

    expect(formTags()).toEqual(['thriller', 'light', 'rewatch']);
    expect(input).toHaveValue('');
  });

  it('removes a tag', async () => {
    const user = userEvent.setup();
    render(<Harness initial={['thriller', 'light']} />);

    await user.click(screen.getByRole('button', { name: 'Remove tag thriller' }));

    expect(formTags()).toEqual(['light']);
  });

  it.each([
    ['', [], 'Type a tag first.'],
    ['x'.repeat(25), [], 'Tags must be 24 characters or fewer.'],
    ['light', ['light'], '“light” is already added.'],
    ['new', ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'], 'Use at most 8 tags.'],
  ])('rejects %j with a readable error', async (draft, initial, message) => {
    const user = userEvent.setup();
    render(<Harness initial={initial} />);
    const input = screen.getByLabelText('Mood tags');

    if (draft) {
      await user.type(input, draft);
    }
    await user.click(screen.getByRole('button', { name: 'Add tag' }));

    expect(screen.getByRole('alert')).toHaveTextContent(message);
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(formTags()).toEqual(initial);
  });
});
