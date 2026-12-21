package assets

import "errors"

const (
	maxHuffmanBits  = 15
	maxInflateBytes = 64 * 1024 * 1024
)

var (
	lenBase = [29]uint16{
		3, 4, 5, 6, 7, 8, 9, 10,
		11, 13, 15, 17, 19, 23, 27, 31,
		35, 43, 51, 59, 67, 83, 99, 115,
		131, 163, 195, 227, 258,
	}
	lenExtra = [29]uint8{
		0, 0, 0, 0, 0, 0, 0, 0,
		1, 1, 1, 1, 2, 2, 2, 2,
		3, 3, 3, 3, 4, 4, 4, 4,
		5, 5, 5, 5, 0,
	}
	distBase = [30]uint16{
		1, 2, 3, 4, 5, 7, 9, 13,
		17, 25, 33, 49, 65, 97, 129, 193,
		257, 385, 513, 769, 1025, 1537, 2049, 3073,
		4097, 6145, 8193, 12289, 16385, 24577,
	}
	distExtra = [30]uint8{
		0, 0, 0, 0, 1, 1, 2, 2,
		3, 3, 4, 4, 5, 5, 6, 6,
		7, 7, 8, 8, 9, 9, 10, 10,
		11, 11, 12, 12, 13, 13,
	}
	clOrder = [19]uint8{
		16, 17, 18, 0, 8, 7, 9, 6, 10, 5,
		11, 4, 12, 3, 13, 2, 14, 1, 15,
	}
)

type bitReader struct {
	src   string
	pos   int
	bits  uint32
	nBits uint
}

func (r *bitReader) readBits(n uint) (uint32, error) {
	for r.nBits < n {
		if r.pos >= len(r.src) {
			return 0, errors.New("unexpected EOF in deflate stream")
		}
		r.bits |= uint32(r.src[r.pos]) << r.nBits
		r.pos++
		r.nBits += 8
	}
	v := r.bits & ((uint32(1) << n) - 1)
	r.bits >>= n
	r.nBits -= n
	return v, nil
}

func (r *bitReader) alignToByte() {
	r.pos -= int(r.nBits / 8)
	r.bits = 0
	r.nBits = 0
}

type huffTable struct {
	count  [maxHuffmanBits + 1]int
	symbol []uint16
}

func buildHuffTable(lengths []uint8) (huffTable, error) {
	var t huffTable
	for _, l := range lengths {
		if int(l) > maxHuffmanBits {
			return t, errors.New("invalid huffman code length")
		}
		t.count[l]++
	}
	if t.count[0] == len(lengths) {
		// Empty table (allowed for distance tree when only literals are emitted).
		return t, nil
	}
	left := 1
	for bits := 1; bits <= maxHuffmanBits; bits++ {
		left <<= 1
		left -= t.count[bits]
		if left < 0 {
			return t, errors.New("oversubscribed huffman tree")
		}
	}

	var offs [maxHuffmanBits + 1]int
	total := 0
	for bits := 1; bits <= maxHuffmanBits; bits++ {
		offs[bits] = total
		total += t.count[bits]
	}
	t.symbol = make([]uint16, total)
	for sym, l := range lengths {
		if l != 0 {
			t.symbol[offs[l]] = uint16(sym)
			offs[l]++
		}
	}
	return t, nil
}

func (r *bitReader) decodeSymbol(t *huffTable) (uint16, error) {
	code := 0
	first := 0
	index := 0
	for bits := 1; bits <= maxHuffmanBits; bits++ {
		b, err := r.readBits(1)
		if err != nil {
			return 0, err
		}
		code |= int(b)
		cnt := t.count[bits]
		if code-cnt < first {
			return t.symbol[index+(code-first)], nil
		}
		index += cnt
		first = (first + cnt) << 1
		code <<= 1
	}
	return 0, errors.New("invalid huffman code")
}

func fixedHuffTables() (huffTable, huffTable) {
	var litLen [288]uint8
	for i := 0; i <= 143; i++ {
		litLen[i] = 8
	}
	for i := 144; i <= 255; i++ {
		litLen[i] = 9
	}
	for i := 256; i <= 279; i++ {
		litLen[i] = 7
	}
	for i := 280; i <= 287; i++ {
		litLen[i] = 8
	}
	var dist [32]uint8
	for i := range dist {
		dist[i] = 5
	}
	lt, _ := buildHuffTable(litLen[:])
	dt, _ := buildHuffTable(dist[:])
	return lt, dt
}

// inflateRawString decompresses an RFC 1951 raw DEFLATE stream directly from a string
// without importing compress/flate (which transitively pulls in fmt and reflect).
func inflateRawString(src string) ([]byte, error) {
	r := bitReader{src: src}
	out := make([]byte, 0, len(src)*4)

	for {
		bfinal, err := r.readBits(1)
		if err != nil {
			return nil, err
		}
		btype, err := r.readBits(2)
		if err != nil {
			return nil, err
		}

		switch btype {
		case 0: // stored (uncompressed) block
			r.alignToByte()
			if r.pos+4 > len(r.src) {
				return nil, errors.New("truncated stored deflate block header")
			}
			length := uint16(r.src[r.pos]) | uint16(r.src[r.pos+1])<<8
			nlen := uint16(r.src[r.pos+2]) | uint16(r.src[r.pos+3])<<8
			r.pos += 4
			if length != ^nlen {
				return nil, errors.New("corrupt stored deflate block length")
			}
			n := int(length)
			if r.pos+n > len(r.src) {
				return nil, errors.New("truncated stored deflate block payload")
			}
			if len(out)+n > maxInflateBytes {
				return nil, errors.New("deflate output exceeds safety limit")
			}
			out = append(out, r.src[r.pos:r.pos+n]...)
			r.pos += n

		case 1, 2: // fixed or dynamic Huffman block
			var litTable, distTable huffTable
			if btype == 1 {
				litTable, distTable = fixedHuffTables()
			} else {
				hlitBits, err := r.readBits(5)
				if err != nil {
					return nil, err
				}
				hdistBits, err := r.readBits(5)
				if err != nil {
					return nil, err
				}
				hclenBits, err := r.readBits(4)
				if err != nil {
					return nil, err
				}
				hlit := int(hlitBits) + 257
				hdist := int(hdistBits) + 1
				hclen := int(hclenBits) + 4
				if hlit > 286 || hdist > 32 {
					return nil, errors.New("invalid dynamic huffman header counts")
				}

				var clLens [19]uint8
				for i := 0; i < hclen; i++ {
					v, err := r.readBits(3)
					if err != nil {
						return nil, err
					}
					clLens[clOrder[i]] = uint8(v)
				}
				clTable, err := buildHuffTable(clLens[:])
				if err != nil {
					return nil, err
				}

				total := hlit + hdist
				lengths := make([]uint8, total)
				for i := 0; i < total; {
					sym, err := r.decodeSymbol(&clTable)
					if err != nil {
						return nil, err
					}
					switch {
					case sym < 16:
						lengths[i] = uint8(sym)
						i++
					case sym == 16:
						if i == 0 {
							return nil, errors.New("invalid repeat code in huffman lengths")
						}
						extra, err := r.readBits(2)
						if err != nil {
							return nil, err
						}
						rep := int(extra) + 3
						if i+rep > total {
							return nil, errors.New("huffman length repeat overflow")
						}
						prev := lengths[i-1]
						for j := 0; j < rep; j++ {
							lengths[i+j] = prev
						}
						i += rep
					case sym == 17:
						extra, err := r.readBits(3)
						if err != nil {
							return nil, err
						}
						rep := int(extra) + 3
						if i+rep > total {
							return nil, errors.New("huffman zero repeat overflow")
						}
						i += rep
					case sym == 18:
						extra, err := r.readBits(7)
						if err != nil {
							return nil, err
						}
						rep := int(extra) + 11
						if i+rep > total {
							return nil, errors.New("huffman long zero repeat overflow")
						}
						i += rep
					default:
						return nil, errors.New("invalid code length symbol")
					}
				}

				litTable, err = buildHuffTable(lengths[:hlit])
				if err != nil {
					return nil, err
				}
				distTable, err = buildHuffTable(lengths[hlit:])
				if err != nil {
					return nil, err
				}
			}

			for {
				sym, err := r.decodeSymbol(&litTable)
				if err != nil {
					return nil, err
				}
				if sym < 256 {
					if len(out) >= maxInflateBytes {
						return nil, errors.New("deflate output exceeds safety limit")
					}
					out = append(out, byte(sym))
					continue
				}
				if sym == 256 {
					break
				}
				lenIdx := int(sym) - 257
				if lenIdx < 0 || lenIdx >= len(lenBase) {
					return nil, errors.New("invalid deflate length symbol")
				}
				length := int(lenBase[lenIdx])
				if eb := uint(lenExtra[lenIdx]); eb > 0 {
					v, err := r.readBits(eb)
					if err != nil {
						return nil, err
					}
					length += int(v)
				}

				distSym, err := r.decodeSymbol(&distTable)
				if err != nil {
					return nil, err
				}
				if int(distSym) >= len(distBase) {
					return nil, errors.New("invalid deflate distance symbol")
				}
				dist := int(distBase[distSym])
				if eb := uint(distExtra[distSym]); eb > 0 {
					v, err := r.readBits(eb)
					if err != nil {
						return nil, err
					}
					dist += int(v)
				}
				if dist <= 0 || dist > len(out) {
					return nil, errors.New("invalid deflate back-reference distance")
				}
				if len(out)+length > maxInflateBytes {
					return nil, errors.New("deflate output exceeds safety limit")
				}
				start := len(out) - dist
				for j := 0; j < length; j++ {
					out = append(out, out[start+j])
				}
			}

		default:
			return nil, errors.New("invalid deflate block type")
		}

		if bfinal != 0 {
			return out, nil
		}
	}
}
